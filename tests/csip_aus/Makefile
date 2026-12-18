# Host tests for components/csip_aus: csip_core.cpp (CSIP-AUS XML resources, DERControl rules).
# Usage: make -C tests/csip_aus
CXX ?= g++
CXXFLAGS ?= -std=c++17 -O1 -g -Wall -Wextra -Werror -fsanitize=address,undefined
COMP := ../../components/csip_aus
BUILD := build

.PHONY: all test clean
all: test

$(BUILD)/test_csip: test_csip.cpp ../test_harness.h $(COMP)/csip_core.h $(COMP)/csip_core.cpp $(COMP)/csip_settings.h
	@mkdir -p $(BUILD)
	$(CXX) $(CXXFLAGS) -I$(COMP) -o $@ test_csip.cpp $(COMP)/csip_core.cpp

test: $(BUILD)/test_csip
	./$(BUILD)/test_csip

clean:
	rm -rf $(BUILD)
