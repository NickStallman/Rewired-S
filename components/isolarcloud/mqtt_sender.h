#pragma once
// Hand-over between the main loop and the task that calls esp-mqtt. Host-buildable.
//
// esp-mqtt holds its API lock while it writes to the broker, for up to network.timeout_ms on a
// stalled connection. Every esp_mqtt_client_* call waits for that lock, so the loop must not make
// one: it queues the call here and gets a token at once. The sender task makes the call and
// reports the packet id; matched() turns PUBACK packet ids back into tokens.
//
// PublishQueue has one QoS 1 chunk in flight, so only the newest token counts: a resend replaces
// the older attempt if that is still waiting here.
#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <mutex>
#include <string>
#include <utility>
#include <vector>

namespace esphome::isolarcloud {

struct SendCommand {
  enum Kind : uint8_t { PUBLISH, SUBSCRIBE, UNSUBSCRIBE };
  Kind kind{PUBLISH};
  int token{0};  ///< 0 for everything that gets no PUBACK
  std::string topic;
  std::vector<uint8_t> payload;
  int qos{1};
  bool retain{false};
};

class MqttSender {
 public:
  static constexpr size_t MAX_COMMANDS = 32;
  static constexpr size_t MAX_EARLY = 64;

  // --- loop ---
  /// Token (> 0) for QoS 1, 0 for QoS 0, < 0 when full or closed.
  int publish(const std::string &topic, const std::vector<uint8_t> &payload, int qos, bool retain) {
    std::lock_guard<std::mutex> l(this->mutex_);
    if (qos > 0) {
      this->commands_.erase(
          std::remove_if(this->commands_.begin(), this->commands_.end(),
                         [](const SendCommand &c) { return c.kind == SendCommand::PUBLISH && c.token != 0; }),
          this->commands_.end());
    }
    if (this->closed_ || this->commands_.size() >= MAX_COMMANDS)
      return -1;
    SendCommand c;
    c.topic = topic;
    c.payload = payload;
    c.qos = qos;
    c.retain = retain;
    if (qos > 0) {
      this->token_ = this->token_ == INT32_MAX ? 1 : this->token_ + 1;
      this->msg_id_ = 0;
      this->early_.clear();
      c.token = static_cast<int>(this->token_);
    }
    this->commands_.push_back(std::move(c));
    return qos > 0 ? static_cast<int>(this->token_) : 0;
  }
  bool subscribe(const std::string &topic, bool on) {
    std::lock_guard<std::mutex> l(this->mutex_);
    if (this->closed_ || this->commands_.size() >= MAX_COMMANDS)
      return false;
    SendCommand c;
    c.kind = on ? SendCommand::SUBSCRIBE : SendCommand::UNSUBSCRIBE;
    c.topic = topic;
    this->commands_.push_back(std::move(c));
    return true;
  }
  /// The token acknowledged by one of these PUBACKs, else 0. A PUBACK can be seen before the sender
  /// task reported the packet id: it is kept until then, so call this every loop.
  int matched(const std::vector<int> &pubacks) {
    std::lock_guard<std::mutex> l(this->mutex_);
    if (this->msg_id_ == 0) {
      for (int id : pubacks) {
        if (this->early_.size() < MAX_EARLY)
          this->early_.push_back(id);
      }
      return 0;
    }
    const bool hit = this->msg_id_ > 0 &&
                     (std::find(pubacks.begin(), pubacks.end(), this->msg_id_) != pubacks.end() ||
                      std::find(this->early_.begin(), this->early_.end(), this->msg_id_) != this->early_.end());
    this->early_.clear();
    if (!hit)
      return 0;
    this->msg_id_ = -1;
    return static_cast<int>(this->token_);
  }
  /// Nothing more goes out; what still waits is dropped.
  void close() {
    std::lock_guard<std::mutex> l(this->mutex_);
    this->closed_ = true;
    this->commands_.clear();
  }

  // --- sender task ---
  /// The next call to make. False: nothing waits.
  bool take(SendCommand &out) {
    std::lock_guard<std::mutex> l(this->mutex_);
    if (this->commands_.empty())
      return false;
    out = std::move(this->commands_.front());
    this->commands_.pop_front();
    return true;
  }
  /// esp-mqtt gave the publish `token` this packet id (< 0: refused, the queue's ack timeout retries).
  void sent(int token, int msg_id) {
    std::lock_guard<std::mutex> l(this->mutex_);
    if (token != 0 && token == this->token_)
      this->msg_id_ = msg_id > 0 ? msg_id : -1;
  }
  bool closed() {
    std::lock_guard<std::mutex> l(this->mutex_);
    return this->closed_;
  }

 protected:
  std::mutex mutex_;
  std::deque<SendCommand> commands_;
  int32_t token_{0};         ///< newest QoS 1 publish
  int msg_id_{-1};           ///< its packet id; 0: not reported yet, -1: refused or acknowledged
  std::vector<int> early_;   ///< PUBACKs seen while msg_id_ was 0
  bool closed_{false};
};

}  // namespace esphome::isolarcloud
