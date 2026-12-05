const config = {
  plugins: {
    "@tailwindcss/postcss": {},
    // The SAME scoping the storefront uses: a theme stylesheet (themes/<slug>/src/styles/) is scoped under html[data-theme="<slug>"], so a theme looks
    // here exactly as it will in the storefront. Referenced, not copied, so the two can never drift.
    "../storefront/postcss/scope-theme.cjs": {},
  },
};

export default config;
