module.exports = ({ config }) => {
  const configuredSchemes = Array.isArray(config.scheme)
    ? config.scheme
    : config.scheme
      ? [config.scheme]
      : [];
  const facebookAppId = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID;
  const schemes = [
    ...configuredSchemes,
    config.ios?.bundleIdentifier,
    ...(facebookAppId ? [`fb${facebookAppId}`] : []),
  ].filter(Boolean);

  return {
    ...config,
    scheme: [...new Set(schemes)],
  };
};
