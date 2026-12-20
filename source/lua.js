import {lauxlib, lua, lualib, to_luastring} from "fengari";

const libraries = {
  _G: lualib.luaopen_base,
  coroutine: lualib.luaopen_coroutine,
  math: lualib.luaopen_math,
  string: lualib.luaopen_string,
  table: lualib.luaopen_table,
  utf8: lualib.luaopen_utf8,
};
const decoder = new TextDecoder("utf-8", {ignoreBOM: true});

function readString(L, index, limit) {
  const bytes = lua.lua_tolstring(L, index);
  return bytes && decoder.decode(bytes.subarray(0, limit * 4)).slice(0, limit);
}

function bind(L, name, fn) {
  lua.lua_pushcfunction(L, fn);
  lua.lua_setglobal(L, to_luastring(name));
}

self.onmessage = ({data: {id, code}}) => {
  const result = {id, logs: [], pixels: Array(32 * 32).fill(null)};
  let L;
  try {
    L = lauxlib.luaL_newstate();
    for (const [name, open] of Object.entries(libraries)) {
      lauxlib.luaL_requiref(L, to_luastring(name), open, true);
      lua.lua_pop(L, 1);
    }
    for (const name of ["dofile", "loadfile", "load"]) {
      lua.lua_pushnil(L);
      lua.lua_setglobal(L, to_luastring(name));
    }
    bind(L, "print", (state) => {
      if (result.logs.length >= 100) return 0;
      const count = lua.lua_gettop(state);
      let line = "";
      for (let index = 1; index <= count; index++) {
        lauxlib.luaL_tolstring(state, index);
        if (line.length < 1000) {
          if (index > 1) line += "\t";
          line += readString(state, -1, 1000 - line.length);
        }
        lua.lua_pop(state, 1);
      }
      result.logs.push(line);
      return 0;
    });
    bind(L, "pixel", (state) => {
      if (lua.lua_type(state, 1) !== lua.LUA_TNUMBER ||
          lua.lua_type(state, 2) !== lua.LUA_TNUMBER ||
          lua.lua_type(state, 3) !== lua.LUA_TSTRING) return 0;
      const x = Math.floor(lua.lua_tonumber(state, 1));
      const y = Math.floor(lua.lua_tonumber(state, 2));
      if (x >= 0 && x < 32 && y >= 0 && y < 32) {
        result.pixels[y * 32 + x] = readString(state, 3, 1000);
      }
      return 0;
    });
    const source = to_luastring(code);
    let status = lauxlib.luaL_loadbufferx(L, source, source.length, to_luastring("@drain.lua"), to_luastring("t"));
    if (status === lua.LUA_OK) status = lua.lua_pcall(L, 0, 0, 0);
    if (status !== lua.LUA_OK) result.error = readString(L, -1, 500) || "Lua error";
  } catch (error) {
    result.error = String(error?.message ?? error).slice(0, 500);
  } finally {
    if (L) lua.lua_close(L);
  }
  self.postMessage(result);
};
