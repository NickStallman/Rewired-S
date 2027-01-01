#include "test_harness.h"

#include "../bcu_diagnostic.h"
#include "../components/sungrow_mqtt/sbh_extra_discovery.h"

using namespace esphome::sungrow_mqtt;

TEST(raw_values_keep_unsigned_precision) {
  const uint8_t bytes[] = {0xFF, 0xFE, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};
  uint32_t value = 0;
  CHECK(rewired_s_bcu::decode_raw_u32(bytes, 4, 4, 0, &value));
  CHECK_EQ(value, UINT32_MAX - 1);
  CHECK(!rewired_s_bcu::decode_raw_u32(bytes, 4, 4, 2, &value));
  CHECK(!rewired_s_bcu::decode_raw_u32(bytes, 2, 4, 0, &value));
  CHECK(!rewired_s_bcu::decode_raw_u32(bytes, 4, 4, 3, &value));
  CHECK(parse_sbh_extra_value("4294967294", value));
  CHECK_EQ(value, UINT32_MAX - 1);
  CHECK(parse_sbh_extra_value("0", value));
  CHECK_EQ(value, 0U);
  for (const char *invalid : {"", "-", "4294967295", "4294967296", "1.5", " 42"})
    CHECK(!parse_sbh_extra_value(invalid, value));
  CHECK(rewired_s_bcu::is_fresh(0, UINT32_MAX, 1));
  CHECK(!rewired_s_bcu::is_fresh(0, UINT32_MAX, 0));
}

TEST(discovery_retries_and_refreshes_only_available_values) {
  SbhExtraCycle cycle;
  size_t configs = 0;
  size_t states = 0;
  const auto provider = [](uint16_t wire, uint32_t &value) {
    value = 123456789;
    return wire == 19804;
  };
  auto configure = [&](const SbhExtraSignal &signal) {
    CHECK_EQ(signal.wire, 19804);
    return ++configs > 1;
  };
  auto publish = [&](const SbhExtraSignal &signal, uint32_t value) {
    CHECK_EQ(signal.wire, 19804);
    CHECK_EQ(value, 123456789U);
    return ++states > 1;
  };
  cycle.step(0, provider, configure, publish);
  CHECK_EQ(configs, 1U);
  CHECK_EQ(states, 0U);
  cycle.step(1, provider, configure, publish);
  cycle.step(2, provider, configure, publish);
  CHECK_EQ(configs, 2U);
  CHECK_EQ(states, 2U);
  for (uint32_t t = 3; t < SBH_EXTRA_COUNT + 2; ++t)
    cycle.step(t, provider, configure, publish);
  cycle.step(SBH_EXTRA_REFRESH_MS - 1, provider, configure, publish);
  CHECK_EQ(states, 2U);
  cycle.step(SBH_EXTRA_REFRESH_MS, provider, configure, publish);
  CHECK_EQ(configs, 2U);
  CHECK_EQ(states, 3U);
  cycle.reset();
  cycle.step(SBH_EXTRA_REFRESH_MS + 1, provider, configure, publish);
  CHECK_EQ(configs, 3U);
  CHECK_EQ(states, 4U);
}

int main() { return th::run_all(); }
