#!/bin/sh
set -eu
lib=$(zig env | sed -n 's/.*"lib_dir": "\(.*\)",/\1/p')
zig c++ -I "$lib/libcxx/include" -I "$lib/libcxxabi/include" -D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_NONE -D_LIBCPP_HAS_NO_VENDOR_AVAILABILITY_ANNOTATIONS -D_LIBCPP_HAS_NO_THREADS -D_LIBCPP_ABI_VERSION=1 -nostdlib++ -fno-exceptions -fno-rtti -target wasm32-wasi -mexec-model=reactor -O3 -Wl,--strip-all -D_LIBCPP_PSTL_CPU_BACKEND_SERIAL -DNDEBUG engine.cpp dsp/*.cpp -Wl,--export=init -Wl,--export=params -Wl,--export=gate -Wl,--export=tick -o engine.wasm
