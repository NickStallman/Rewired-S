#pragma once
// The interface carrying traffic in an image with Ethernet and Wi-Fi (common/network.yaml,
// `network: priority: [ethernet, wifi]`): Ethernet while it is connected, else Wi-Fi.

#include <cstdio>

#include "esphome/core/defines.h"
#ifdef USE_LWIP
#include "esphome/core/helpers.h"
#include "lwip/dns.h"
#endif

#ifdef USE_NETWORK

#include "esphome/components/network/ip_address.h"
#include "esphome/components/network/util.h"
#ifdef USE_ETHERNET
#include "esphome/components/ethernet/ethernet_component.h"
#endif
#ifdef USE_WIFI
#include "esphome/components/wifi/wifi_component.h"
#endif

namespace esphome::sungrow_board {

inline bool ethernet_connected() {
#ifdef USE_ETHERNET
  return ethernet::global_eth_component != nullptr && ethernet::global_eth_component->is_connected();
#else
  return false;
#endif
}

inline bool wifi_connected() {
#ifdef USE_WIFI
  return wifi::global_wifi_component != nullptr && wifi::global_wifi_component->is_connected();
#else
  return false;
#endif
}

/// "ethernet", "wifi", or "none" while neither is connected.
inline const char *active_network_name() {
  if (ethernet_connected())
    return "ethernet";
  if (wifi_connected())
    return "wifi";
  return "none";
}

/// Addresses of the active interface; empty while neither is connected.
inline network::IPAddresses active_ip_addresses() {
#ifdef USE_ETHERNET
  if (ethernet_connected())
    return ethernet::global_eth_component->get_ip_addresses();
#endif
#ifdef USE_WIFI
  if (wifi_connected())
    return wifi::global_wifi_component->get_ip_addresses();
#endif
  return {};
}

/// First IPv4 address of the active interface as text, "" if none.
inline std::string active_ipv4_text() {
  char buf[network::IP_ADDRESS_BUFFER_SIZE] = "";
  for (const auto &a : active_ip_addresses()) {
    if (a.is_ip4() && a.is_set()) {
      a.str_to(buf);
      break;
    }
  }
  return buf;
}

/// The DNS server of the active interface as text, "" if it has none.
inline std::string active_dns_server() {
#ifdef USE_ETHERNET
  esp_netif_t *netif = nullptr;
  if (ethernet_connected())
    netif = ethernet::global_eth_component->get_esp_netif();
  else if (wifi_connected())
    netif = wifi::global_wifi_component->get_esp_netif_sta();
  if (netif == nullptr)
    return "";
  esp_netif_dns_info_t dns = {};
  if (esp_netif_get_dns_info(netif, ESP_NETIF_DNS_MAIN, &dns) != ESP_OK)
    return "";
  if (dns.ip.u_addr.ip4.addr == 0)
    return "";
  char buf[32];
  snprintf(buf, sizeof(buf), "%d.%d.%d.%d", (int) ((dns.ip.u_addr.ip4.addr >> 0) & 0xFF),
           (int) ((dns.ip.u_addr.ip4.addr >> 8) & 0xFF), (int) ((dns.ip.u_addr.ip4.addr >> 16) & 0xFF),
           (int) ((dns.ip.u_addr.ip4.addr >> 24) & 0xFF));
  return buf;
#endif
  return "";
}

/// The DNS server lwIP itself uses, as text, "" if the list is empty. That list is what a name
/// lookup asks, and it is emptied by every DHCP client start (ESP-IDF `dns_clear_servers`).
inline std::string lwip_dns_server() {
#ifdef USE_LWIP
  ip_addr_t addr = {};
  {
    LwIPLock lock;
    if (dns_getserver(&addr) != ESP_OK)
      return "";
  }
  if (ip_addr_isany_val(addr))
    return "";
  char buf[32];
  snprintf(buf, sizeof(buf), "%d.%d.%d.%d", (int) ((addr.u_addr.ip4.addr >> 0) & 0xFF),
           (int) ((addr.u_addr.ip4.addr >> 8) & 0xFF), (int) ((addr.u_addr.ip4.addr >> 16) & 0xFF),
           (int) ((addr.u_addr.ip4.addr >> 24) & 0xFF));
  return buf;
#else
  return "";
#endif
}

/// Republish the active interface's DNS server to lwIP.
///
/// The ESP-IDF default-netif switch copies the DNS servers of the interface that owns the default
/// route, and every DHCP client start clears the global list (`esp_netif_dhcpc_start` ->
/// `dns_clear_servers`). The Ethernet component retries its lease every 15 s, so on a dongle
/// without a cable the list stays empty until the Wi-Fi lease is renewed - and every name lookup
/// fails at once ("getaddrinfo() returns 202"), which takes the cloud uplink down with it.
///
/// A lease without a DNS server falls back to the gateway: the router is the usual resolver.
inline void refresh_dns_servers() {
#ifdef USE_ETHERNET
  esp_netif_t *netif = nullptr;
  if (ethernet_connected())
    netif = ethernet::global_eth_component->get_esp_netif();
  else if (wifi_connected())
    netif = wifi::global_wifi_component->get_esp_netif_sta();
  if (netif == nullptr)
    return;
  esp_netif_dns_info_t dns = {};
  if (esp_netif_get_dns_info(netif, ESP_NETIF_DNS_MAIN, &dns) != ESP_OK)
    return;
  if (dns.ip.u_addr.ip4.addr == 0) {
    esp_netif_ip_info_t ip = {};
    if (esp_netif_get_ip_info(netif, &ip) != ESP_OK || ip.gw.addr == 0)
      return;  // no server and no gateway to ask
    dns.ip.u_addr.ip4.addr = ip.gw.addr;
  }
  esp_netif_set_dns_info(netif, ESP_NETIF_DNS_MAIN, &dns);
#endif
}

}  // namespace esphome::sungrow_board

#endif  // USE_NETWORK
