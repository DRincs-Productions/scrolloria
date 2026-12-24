import { defineConfig } from "tsup";

export default defineConfig([
    {
        target: "es2020",
        entry: {
            index: "src/index.ts",
        },
        format: ["cjs", "esm"],
        // RPGoria is an internal detail: its code and its types are included in the package.
        dts: { resolve: [/^@drincs\/rpgoria/] },
        noExternal: [/^@drincs\/rpgoria/],
        treeshake: true,
        clean: false,
        minify: true,
        bundle: true,
        skipNodeModulesBundle: false,
        external: [/^@drincs\/pixi-vn/, /^@drincs\/nqtr/, "pixi.js"],
        outExtension({ format }) {
            return {
                js: format === "esm" ? ".mjs" : ".cjs",
            };
        },
    },
]);
