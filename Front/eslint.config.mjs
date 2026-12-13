import js from "@eslint/js";
import globals from "globals";

export default [
    {
        ignores: ["assets/**", "jquery-3.6.0.min.js"],
    },
    js.configs.recommended,
    {
        files: ["*.js"],
        languageOptions: {
            ecmaVersion: 2021,
            sourceType: "module",
            globals: {
                ...globals.browser,
                ...globals.jquery,
                ...globals.commonjs,
                Chart: "readonly",
                L: "readonly",
                bootstrap: "readonly",
            },
        },
    },
];
