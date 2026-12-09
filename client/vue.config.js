module.exports = {
  chainWebpack(config) {
    if (config.optimization.minimizers.has('terser')) {
      config.optimization.minimizer('terser').tap(([options]) => [
        // The Vue CLI 4 Terser cache uses MD4, unavailable on modern Node.js.
        // Disable only that cache; leave production minification enabled.
        { ...options, cache: false }
      ])
    }
  }
}
