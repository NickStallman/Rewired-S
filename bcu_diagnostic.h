#pragma once

#include <cstddef>
#include <cstdint>

namespace rewired_s_bcu {

// Modbus callback data is big-endian by register. The SBH observations use
// low-word-first U32 pairs, so the first register is the low 16-bit word.
inline bool decode_raw_u32(const uint8_t *data, size_t nregs, size_t expected_regs,
                            size_t first_word, uint32_t *value) {
  if (data == nullptr || value == nullptr || nregs != expected_regs ||
      first_word >= nregs || nregs - first_word < 2)
    return false;

  const uint32_t low = (uint32_t(data[first_word * 2]) << 8) | data[first_word * 2 + 1];
  const size_t high_word = first_word + 1;
  const uint32_t high = (uint32_t(data[high_word * 2]) << 8) | data[high_word * 2 + 1];
  const uint32_t decoded = low | (high << 16);
  if (decoded == UINT32_MAX)
    return false;  // Modbus all-ones sentinel; do not expose it as a measurement.
  *value = decoded;
  return true;
}

inline bool is_fresh(uint32_t now_ms, uint32_t last_good_ms, uint32_t max_age_ms) {
  return static_cast<uint32_t>(now_ms - last_good_ms) <= max_age_ms;
}

}  // namespace rewired_s_bcu
