module.exports = {
  test: {
    environment: "node",
    globals: true,
    testTimeout: 60000,
    hookTimeout: 60000,
    setupFiles: ["./tests/setup.js"],
  },
};
