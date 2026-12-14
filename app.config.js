module.exports = ({ config }) => {
  const isDev = process.env.STUDIOMAX_DEV === "1";

  return {
    ...config,
    name: isDev ? "StudioMax DEV" : "StudioMax",
    scheme: isDev ? "studiomax-dev" : "studiomax",

    android: {
      ...config.android,
      package: isDev
        ? "com.jcorreiacarvalho.studiomax.dev"
        : "com.jcorreiacarvalho.studiomax",
    },
  };
};