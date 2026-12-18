// Host tests for components/csip_aus/csip_core.cpp: the CSIP-AUS (IEEE 2030.5) XML resources,
// DERControl selection, response planning, DER documents and inverter command mapping.
// Build/run: make -C tests/csip_aus
#include <string>
#include <vector>

#include "../test_harness.h"
#include "csip_core.h"
#include "csip_settings.h"

using namespace esphome::csip_aus;

TEST(dcap_and_time) {
  const std::string dcap =
      R"(<DeviceCapability xmlns="urn:ieee:std:2030.5:ns" href="/api/v2/dcap">)"
      R"(<TimeLink href="/api/v2/tm"/>)"
      R"(<EndDeviceListLink all="5" href="/api/v2/edev"/>)"
      R"(<MirrorUsagePointListLink all="0" href="/api/v2/mup"/>)"
      R"(</DeviceCapability>)";
  DeviceCapability d = parse_dcap(dcap);
  CHECK(d.time_link == "/api/v2/tm");
  CHECK(d.end_device_list_link == "/api/v2/edev");
  CHECK(d.mirror_usage_point_list_link == "/api/v2/mup");
  CHECK(parse_time("<Time><currentTime>1772604900</currentTime><quality>7</quality></Time>") == 1772604900);
  CHECK(parse_time("<Time/>") == 0);
  CHECK(resolve_url("https://csip.example/api/v2", "/api/v2/derp/1/derc") == "https://csip.example/api/v2/derp/1/derc");
  CHECK(resolve_url("https://csip.example/api/v2/", "derp/1") == "https://csip.example/api/v2/derp/1");
  CHECK(resolve_url("https://csip.example/api/v2", "/tm") == "https://csip.example/tm");
  CHECK(resolve_url("https://csip.example", "https://other.example/x") == "https://other.example/x");
}

TEST(end_devices_and_programs) {
  const std::string edev =
      R"(<EndDeviceList xmlns="urn:ieee:std:2030.5:ns" all="2" results="2">)"
      R"(<EndDevice href="/edev/1"><mRID>AA</mRID><LFDI>518C61748B9C454A99D44A5260F0E8996E5F89B7</LFDI>)"
      R"(<DERListLink href="/edev/1/der" all="1"/>)"
      R"(<FunctionSetAssignmentsListLink href="/edev/1/fsa" all="1"/></EndDevice>)"
      R"(<EndDevice href="/edev/2"><LFDI>1111111111111111111111111111111111111111</LFDI>)"
      R"(<FunctionSetAssignmentsListLink href="/edev/2/fsa" all="1"/></EndDevice>)"
      R"(</EndDeviceList>)";
  auto devs = parse_end_devices(edev);
  CHECK_EQ(devs.size(), 2u);
  CHECK(devs[0].href == "/edev/1");
  CHECK(devs[0].der_list == "/edev/1/der");
  CHECK(devs[0].fsa_list == "/edev/1/fsa");
  const EndDevice *found = find_end_device(devs, "518c61748b9c454a99d44a5260f0e8996e5f89b7");
  CHECK(found != nullptr && found->href == "/edev/1");
  CHECK(find_end_device(devs, "0000000000000000000000000000000000000000") == &devs[0]);
  CHECK(find_end_device({}, "x") == nullptr);

  const std::string fsa = R"(<FunctionSetAssignmentsList><FunctionSetAssignments href="/edev/1/fsa/0">)"
                          R"(<DERProgramListLink href="/edev/1/fsa/0/derp" all="1"/>)"
                          R"(</FunctionSetAssignments></FunctionSetAssignmentsList>)";
  auto fsas = parse_fsa_list(fsa);
  CHECK_EQ(fsas.size(), 1u);
  CHECK(fsas[0].der_program_list == "/edev/1/fsa/0/derp");

  const std::string derp = R"(<DERProgramList><DERProgram href="/derp/1"><primacy>1</primacy>)"
                           R"(<DefaultDERControlLink href="/derp/1/dderc"/>)"
                           R"(<DERControlListLink href="/derp/1/derc" all="2"/></DERProgram>)"
                           R"(<DERProgram href="/derp/2"><primacy>3</primacy>)"
                           R"(<DERControlListLink href="/derp/2/derc" all="0"/></DERProgram>)"
                           R"(</DERProgramList>)";
  auto progs = parse_derp_list(derp);
  CHECK_EQ(progs.size(), 2u);
  CHECK_EQ(progs[0].primacy, 1);
  CHECK(progs[0].derc_list == "/derp/1/derc");
  CHECK(progs[0].dderc == "/derp/1/dderc");
  CHECK_EQ(progs[1].primacy, 3);
}

TEST(der_controls) {
  const std::string derc =
      R"(<DERControlList xmlns="urn:ieee:std:2030.5:ns" xmlns:csipaus="https://csipaus.org/ns" all="2" results="2">)"
      R"(<DERControl responseRequired="03" replyTo="/api/v2/rsps/1/rsp" href="/derp/1/derc/A">)"
      R"(<mRID>A</mRID><interval><start>1772604900</start><duration>900</duration></interval>)"
      R"(<DERControlBase>)"
      R"(<csipaus:opModExpLimW><multiplier>1</multiplier><value>2700</value></csipaus:opModExpLimW>)"
      R"(<csipaus:opModImpLimW><value>20000</value></csipaus:opModImpLimW>)"
      R"(<csipaus:opModGenLimW><multiplier>0</multiplier><value>4500</value></csipaus:opModGenLimW>)"
      R"(<csipaus:opModLoadLimW><value>3000</value></csipaus:opModLoadLimW>)"
      R"(<opModMaxLimW>5000</opModMaxLimW>)"
      R"(<opModConnect>true</opModConnect>)"
      R"(<opModEnergize>false</opModEnergize>)"
      R"(<rampTms>500</rampTms>)"
      R"(</DERControlBase></DERControl>)"
      R"(<DERControl responseRequired="00" href="/derp/1/derc/B">)"
      R"(<mRID>B</mRID><interval><start>1772605800</start><duration>300</duration></interval>)"
      R"(<DERControlBase><csipaus:opModExpLimW><value>0</value></csipaus:opModExpLimW></DERControlBase>)"
      R"(</DERControl>)"
      R"(</DERControlList>)";
  auto xs = parse_derc_list(derc);
  CHECK_EQ(xs.size(), 2u);
  const Control &a = xs[0];
  CHECK(a.mrid == "A");
  CHECK_EQ(a.response_required, 3);
  CHECK(a.reply_to == "/api/v2/rsps/1/rsp");
  CHECK_EQ(a.start, 1772604900);
  CHECK_EQ(a.duration, 900);
  CHECK(a.has_exp_lim && a.exp_lim_w == 27000.0);
  CHECK(a.has_imp_lim && a.imp_lim_w == 20000.0);
  CHECK(a.has_gen_lim && a.gen_lim_w == 4500.0);
  CHECK(a.has_load_lim && a.load_lim_w == 3000.0);
  CHECK(a.has_max_lim && a.max_lim_pct == 5000.0);
  CHECK(a.has_connect && a.connect);
  CHECK(a.has_energize && !a.energize);
  CHECK(a.ramp_s == 5.0);
  CHECK(a.active(1772604900) && a.active(1772605799) && !a.active(1772605800));
  CHECK(xs[1].has_exp_lim && xs[1].exp_lim_w == 0.0);
  CHECK_EQ(xs[1].response_required, 0);

  Control d;
  CHECK(parse_dderc(R"(<DefaultDERControl xmlns="urn:ieee:std:2030.5:ns" href="/derp/1/dderc">)"
                    R"(<DERControlBase><csipaus:opModExpLimW xmlns:csipaus="https://csipaus.org/ns">)"
                    R"(<value>15000</value></csipaus:opModExpLimW></DERControlBase></DefaultDERControl>)",
                    d));
  CHECK(d.has_exp_lim && d.exp_lim_w == 15000.0);
  CHECK(d.is_default);
  CHECK(!parse_dderc("<DefaultDERControl/>", d));

  // Simple-type values and self-closing control base do not confuse the parser.
  const auto x = parse_derc_list(R"(<DERControlList><DERControl responseRequired="0F" replyTo="/r">)"
                                 R"(<mRID>C</mRID><interval><start>10</start><duration>20</duration></interval>)"
                                 R"(<DERControlBase><opModConnect>0</opModConnect>)"
                                 R"(<opModEnergize><value>1</value></opModEnergize>)"
                                 R"(<opModMaxLimW><value>4250</value></opModMaxLimW>)"
                                 R"(</DERControlBase></DERControl></DERControlList>)");
  CHECK_EQ(x.size(), 1u);
  CHECK_EQ(x[0].response_required, 0x0F);
  CHECK(x[0].has_connect && !x[0].connect);
  CHECK(x[0].has_energize && x[0].energize);
  CHECK(x[0].has_max_lim && x[0].max_lim_pct == 4250.0);
}

TEST(control_selection) {
  Control p1;
  p1.mrid = "P1";
  p1.start = 100;
  p1.duration = 100;
  p1.primacy = 1;
  p1.has_exp_lim = true;
  p1.exp_lim_w = 5000;
  Control p3 = p1;
  p3.mrid = "P3";
  p3.primacy = 3;
  p3.exp_lim_w = 1000;
  Control future = p1;
  future.mrid = "F";
  future.start = 500;
  Control deflt;
  deflt.mrid = "D";
  deflt.primacy = 2;
  deflt.has_exp_lim = true;
  deflt.exp_lim_w = 0;

  Control out;
  CHECK(select_control({p3, p1, future}, {}, 150, out));
  CHECK(out.mrid == "P1");  // lowest primacy wins
  CHECK(!select_control({future}, {}, 150, out));  // nothing active, no default
  CHECK(select_control({future}, {deflt}, 150, out) && out.mrid == "D");  // default when none active
  deflt.primacy = 0;
  CHECK(select_control({p1}, {deflt, p3}, 150, out) && out.mrid == "P1");  // active beats default
  CHECK(select_control({}, {deflt}, 150, out) && out.mrid == "D");
  // A later-starting control of the same program wins the tie.
  Control later = p1;
  later.mrid = "L";
  later.start = 120;
  CHECK(select_control({p1, later}, {}, 150, out) && out.mrid == "L");
  // Defaults: lowest primacy wins.
  Control d2 = deflt;
  d2.mrid = "D2";
  d2.primacy = 1;
  CHECK(select_control({}, {deflt, d2}, 150, out) && out.mrid == "D");
}

TEST(response_planning) {
  Control a;
  a.mrid = "A";
  a.start = 100;
  a.duration = 100;
  a.response_required = 0x7;
  a.reply_to = "/rsp/A";
  Control b = a;
  b.mrid = "B";
  b.start = 150;
  b.duration = 100;
  b.reply_to = "/rsp/B";
  Control c = a;
  c.mrid = "C";
  c.start = 120;
  c.duration = 40;
  c.reply_to = "/rsp/C";
  ResponseState st;

  // Poll 1 at t=110: A active -> received + started.
  auto r = plan_responses({a, b, c}, &a, 110, st);
  CHECK_EQ(r.size(), 4u);  // A received/started, B received, C received
  auto has = [](const std::vector<PlannedResponse> &v, const char *mrid, ResponseStatus s) {
    for (const auto &p : v)
      if (p.mrid == mrid && p.status == s)
        return true;
    return false;
  };
  CHECK(has(r, "A", ResponseStatus::RECEIVED));
  CHECK(has(r, "A", ResponseStatus::STARTED));
  CHECK(has(r, "B", ResponseStatus::RECEIVED));
  CHECK(has(r, "C", ResponseStatus::RECEIVED));

  // Poll 2 at t=125: nothing new for A, C is active (started), A superseded.
  r = plan_responses({a, b, c}, &c, 125, st);
  CHECK(has(r, "C", ResponseStatus::STARTED));
  CHECK(has(r, "A", ResponseStatus::SUPERSEDED));
  CHECK(!has(r, "A", ResponseStatus::RECEIVED));
  CHECK_EQ(r.size(), 2u);

  // Poll 3 at t=200: C and A ended; completed for both (C was started; A was started).
  r = plan_responses({a, b, c}, &b, 200, st);
  CHECK(has(r, "A", ResponseStatus::COMPLETED));
  CHECK(has(r, "C", ResponseStatus::COMPLETED));
  CHECK(has(r, "B", ResponseStatus::STARTED));
  CHECK(!has(r, "C", ResponseStatus::STARTED));
  // Responses already sent are not repeated.
  r = plan_responses({a, b, c}, &b, 210, st);
  CHECK(!has(r, "A", ResponseStatus::COMPLETED));
  CHECK(!has(r, "B", ResponseStatus::STARTED));

  // A control with responseRequired=0 never produces a response; default control (no mRID) none.
  Control q = a;
  q.mrid = "Q";
  q.response_required = 0;
  ResponseState st2;
  Control deflt = a;
  deflt.mrid.clear();
  CHECK(plan_responses({q}, &deflt, 110, st2).empty());
  // A replyTo-less control is not posted anywhere.
  Control n = a;
  n.mrid = "N";
  n.reply_to.clear();
  ResponseState st3;
  CHECK(plan_responses({n}, &n, 110, st3).empty());

  Control x;
  x.response_required = 0x7;
  CHECK(response_wanted(x, ResponseStatus::RECEIVED));
  CHECK(response_wanted(x, ResponseStatus::STARTED));
  CHECK(response_wanted(x, ResponseStatus::COMPLETED));
  CHECK(!response_wanted(x, ResponseStatus::SUPERSEDED));
  x.response_required = 0x3;
  CHECK(!response_wanted(x, ResponseStatus::COMPLETED));
}

TEST(der_documents) {
  const std::string r = build_control_response("ABC", ResponseStatus::STARTED, "518C6174", 1772604900);
  CHECK(r.find("<status>2</status>") != std::string::npos);
  CHECK(r.find("<subject>ABC</subject>") != std::string::npos);
  CHECK(r.find("<endDeviceLFDI>518C6174</endDeviceLFDI>") != std::string::npos);
  CHECK(r.find("<createdDateTime>1772604900</createdDateTime>") != std::string::npos);
  CHECK(r.find("xmlns=\"urn:ieee:std:2030.5:ns\"") != std::string::npos);

  const uint32_t modes = MODE_CONNECT | MODE_ENERGIZE | MODE_MAX_LIM_W;
  const std::string cap = build_der_capability(5000, modes, DOE_EXP_LIM_W);
  CHECK(cap.find("<modesSupported>0010000C</modesSupported>") != std::string::npos);
  CHECK(cap.find("<rtgMaxW><multiplier>0</multiplier><value>5000</value></rtgMaxW>") != std::string::npos);
  CHECK(cap.find("<type>4</type>") != std::string::npos);
  CHECK(cap.find("<csipaus:doeModesSupported>01</csipaus:doeModesSupported>") != std::string::npos);
  CHECK(cap.find("xmlns:csipaus=\"https://csipaus.org/ns\"") != std::string::npos);
  CHECK(build_der_capability(5000, modes, DOE_EXP_LIM_W, "https://csipaus.org/ns/v1.3").find(
            "xmlns:csipaus=\"https://csipaus.org/ns/v1.3\"") != std::string::npos);

  const std::string set = build_der_settings(5000, modes, DOE_EXP_LIM_W, 100, 1772604900);
  CHECK(set.find("<modesEnabled>0010000C</modesEnabled>") != std::string::npos);
  CHECK(set.find("<setMaxW><multiplier>0</multiplier><value>5000</value></setMaxW>") != std::string::npos);
  CHECK(set.find("<setGradW>100</setGradW>") != std::string::npos);
  CHECK(set.find("<updatedTime>1772604900</updatedTime>") != std::string::npos);
  CHECK(set.find("<csipaus:doeModesEnabled>01</csipaus:doeModesEnabled>") != std::string::npos);
  // Large ratings use a multiplier so the value fits Int16.
  CHECK(build_der_capability(50000, modes, 1).find("<value>5000</value>") != std::string::npos);

  const std::string on = build_der_status(true, 1772604900);
  CHECK(on.find("<genConnectStatus><dateTime>1772604900</dateTime><value>07</value></genConnectStatus>") !=
        std::string::npos);
  CHECK(on.find("<operationalModeStatus><dateTime>1772604900</dateTime><value>2</value></operationalModeStatus>") !=
        std::string::npos);
  CHECK(on.find("<readingTime>1772604900</readingTime>") != std::string::npos);
  const std::string off = build_der_status(false, 5);
  CHECK(off.find("<value>00</value>") != std::string::npos);
  CHECK(off.find("<value>1</value>") != std::string::npos);
}

TEST(inverter_commands) {
  AppliedState st;
  auto run = [&](const Control *c, double rated, AppliedState &state) {
    auto cmds = plan_commands(c, rated, state);
    for (const auto &cmd : cmds)
      mark_applied(&state, cmd);
    return cmds;
  };
  Control c;
  c.mrid = "E";
  c.has_exp_lim = true;
  c.exp_lim_w = 2500;
  // 50 % of a 5 kW inverter.
  auto cmds = run(&c, 5000, st);
  CHECK_EQ(cmds.size(), 1u);
  CHECK(cmds[0].kind == CommandKind::SET_LIMIT && cmds[0].limit_tenths == 500);
  CHECK(st.limit_tenths == 500);
  // Same control again: no writes.
  CHECK(plan_commands(&c, 5000, st).empty());
  // A refused write leaves the state unchanged, so the command is planned again.
  AppliedState unchanged = st;
  CHECK_EQ(plan_commands(&c, 5000, unchanged).size(), 0u);
  // Limit changes.
  c.exp_lim_w = 1000;
  cmds = run(&c, 5000, st);
  CHECK_EQ(cmds.size(), 1u);
  CHECK(cmds[0].kind == CommandKind::SET_LIMIT && cmds[0].limit_tenths == 200);
  // Export limit above the rating: no effective limit -> clear.
  c.exp_lim_w = 9000;
  cmds = run(&c, 5000, st);
  CHECK_EQ(cmds.size(), 1u);
  CHECK(cmds[0].kind == CommandKind::CLEAR_LIMIT);
  CHECK_EQ(st.limit_tenths, -1);
  CHECK(plan_commands(&c, 5000, st).empty());

  // opModMaxLimW (hundredths of a percent) wins when lower than the export limit.
  c.has_max_lim = true;
  c.max_lim_pct = 3000;  // 30 %
  c.exp_lim_w = 4000;    // 80 %
  cmds = run(&c, 5000, st);
  CHECK_EQ(cmds.size(), 1u);
  CHECK(cmds[0].kind == CommandKind::SET_LIMIT && cmds[0].limit_tenths == 300);
  // Limit and stop in one control: limit first, then stop.
  st.limit_tenths = -1;  // pretend the limit was cleared in the meantime
  c.has_connect = true;
  c.connect = false;
  cmds = run(&c, 5000, st);
  CHECK_EQ(cmds.size(), 2u);
  CHECK(cmds[0].kind == CommandKind::SET_LIMIT);
  CHECK(cmds[1].kind == CommandKind::STOP);
  CHECK(st.stopped);
  CHECK(plan_commands(&c, 5000, st).empty());
  // No control: restart and clear the limit.
  cmds = run(nullptr, 5000, st);
  CHECK_EQ(cmds.size(), 2u);
  CHECK(cmds[0].kind == CommandKind::CLEAR_LIMIT);
  CHECK(cmds[1].kind == CommandKind::START);
  CHECK(!st.stopped && st.limit_tenths == -1);
  CHECK(plan_commands(nullptr, 5000, st).empty());

  // opModEnergize false also stops; connect true does not start while energize says false.
  AppliedState s2;
  Control c2;
  c2.has_connect = true;
  c2.connect = true;
  c2.has_energize = true;
  c2.energize = false;
  cmds = run(&c2, 5000, s2);
  CHECK_EQ(cmds.size(), 1u);
  CHECK(cmds[0].kind == CommandKind::STOP);
  c2.energize = true;
  cmds = run(&c2, 5000, s2);
  CHECK_EQ(cmds.size(), 1u);
  CHECK(cmds[0].kind == CommandKind::START);
  // Import / generation / load limits alone do not write anything.
  AppliedState s3;
  Control c3;
  c3.has_imp_lim = true;
  c3.imp_lim_w = 100;
  c3.has_gen_lim = true;
  c3.has_load_lim = true;
  CHECK(plan_commands(&c3, 5000, s3).empty());
  // Unknown rating cannot turn an export limit into a percentage; nothing is written.
  AppliedState s4;
  Control c4;
  c4.has_exp_lim = true;
  c4.exp_lim_w = 1000;
  CHECK(plan_commands(&c4, 0, s4).empty());
  // Zero export limit -> 0 %.
  AppliedState s5;
  c4.exp_lim_w = 0;
  cmds = run(&c4, 5000, s5);
  CHECK_EQ(cmds.size(), 1u);
  CHECK(cmds[0].kind == CommandKind::SET_LIMIT && cmds[0].limit_tenths == 0);
}

TEST(runtime_settings) {
  const std::string good =
      "base_url=https://utility.example/api/v2/\r\n"
      "rated_w=5000\r\n"
      "enabled=0\r\n"
      "lfdi=518c61748b9c454a99d44a5260f0e8996e5f89b7\r\n"
      "poll_ms=60000\r\n"
      "set_grad_w=250\r\n"
      "device=1\r\n"
      "csip_namespace=https://csipaus.org/ns/v1.3\r\n"
      "---CERT---\r\n"
      "-----BEGIN CERTIFICATE-----\r\n"
      "AAAA\r\n"
      "-----END CERTIFICATE-----\r\n"
      "---KEY---\r\n"
      "-----BEGIN PRIVATE KEY-----\r\n"
      "BBBB\r\n"
      "-----END PRIVATE KEY-----\r\n"
      "---CA---\r\n";
  RuntimeSettings s;
  std::string why;
  CHECK(parse_runtime_settings_body(good, &s, &why));
  CHECK(s.base_url == "https://utility.example/api/v2");
  CHECK(s.rated_w == 5000.0);
  CHECK(!s.enabled);
  CHECK(s.lfdi == "518C61748B9C454A99D44A5260F0E8996E5F89B7");
  CHECK(s.poll_ms == 60000);
  CHECK(s.set_grad_w == 250);
  CHECK(s.device == 1);
  CHECK(s.csip_namespace == "https://csipaus.org/ns/v1.3");
  CHECK(s.client_cert.find("BEGIN CERTIFICATE") != std::string::npos);
  CHECK(s.client_key.find("BEGIN PRIVATE KEY") != std::string::npos);
  CHECK(s.ca_cert.empty());
  CHECK(validate_runtime_settings(s, nullptr));

  // Defaults: enabled, 30 s, setGradW 100, device 0, v1.2 namespace, optional CA.
  const std::string minimal =
      "base_url=https://utility.example/dcap\nrated_w=5000\n"
      "---CERT---\n-----BEGIN CERTIFICATE-----\nA\n-----END CERTIFICATE-----\n"
      "---KEY---\n-----BEGIN PRIVATE KEY-----\nB\n-----END PRIVATE KEY-----\n"
      "---CA---\n-----BEGIN CERTIFICATE-----\nC\n-----END CERTIFICATE-----\n";
  CHECK(parse_runtime_settings_body(minimal, &s, &why));
  CHECK(s.base_url == "https://utility.example/dcap");
  CHECK(s.enabled && s.poll_ms == 30000 && s.set_grad_w == 100 && s.device == 0);
  CHECK(s.csip_namespace == "https://csipaus.org/ns");
  CHECK(!s.ca_cert.empty());

  // Missing or invalid pieces are refused with a reason.
  CHECK(!parse_runtime_settings_body("", &s, &why) && !why.empty());
  CHECK(!parse_runtime_settings_body("rated_w=5000\n---CERT---\nA\n---KEY---\nB\n", &s, &why));
  CHECK(!parse_runtime_settings_body(
             "base_url=http://x\nrated_w=5000\n---CERT---\n-----BEGIN CERTIFICATE-----\n"
             "-----END CERTIFICATE-----\n---KEY---\n-----BEGIN PRIVATE KEY-----\n-----END PRIVATE KEY-----\n",
             &s, &why));
  CHECK(!parse_runtime_settings_body(
             "base_url=https://x\nrated_w=0\n---CERT---\n-----BEGIN CERTIFICATE-----\n"
             "-----END CERTIFICATE-----\n---KEY---\n-----BEGIN PRIVATE KEY-----\n-----END PRIVATE KEY-----\n",
             &s, &why));
  CHECK(!parse_runtime_settings_body(
             "base_url=https://x\nrated_w=5000\nlfdi=1234\n---CERT---\n-----BEGIN CERTIFICATE-----\n"
             "-----END CERTIFICATE-----\n---KEY---\n-----BEGIN PRIVATE KEY-----\n-----END PRIVATE KEY-----\n",
             &s, &why));
  CHECK(!parse_runtime_settings_body(
             "base_url=https://x\nrated_w=5000\n---CERT---\n-----BEGIN CERTIFICATE-----\n", &s, &why));
  CHECK(!parse_runtime_settings_body(
             "base_url=https://x\nrated_w=5000\nunknown=1\n---CERT---\n-----BEGIN CERTIFICATE-----\n"
             "-----END CERTIFICATE-----\n---KEY---\n-----BEGIN PRIVATE KEY-----\n-----END PRIVATE KEY-----\n",
             &s, &why));
}

TEST(xml_helpers) {
  CHECK(xml_text("<a><b> x &amp; y </b></a>", "b") == "x & y");
  CHECK(xml_text("<ns2:opModExpLimW><value>7</value></ns2:opModExpLimW>", "opModExpLimW") == "<value>7</value>");
  CHECK(xml_attr(R"(<DERControl responseRequired="03" replyTo="/r">x</DERControl>)", "DERControl", "replyTo") == "/r");
  CHECK(xml_attr(R"(<X a="1"/>)", "X", "b").empty());
  CHECK_EQ(xml_elements("<L><I>1</I><I>2</I></L>", "I").size(), 2u);
  CHECK(xml_text("<A><A>in</A></A>", "A") == "<A>in</A>");
  CHECK(xml_unescape("&lt;&gt;&quot;&apos;&amp;") == "<>\"'&");
}

int main() { return th::run_all(); }
