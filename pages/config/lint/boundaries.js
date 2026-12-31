export const featureAliases = [
  '@auth',
  '@barcode',
  '@dashboard',
  '@home',
  '@mobile-id',
  '@profile',
];
export const legacyAliasPatterns = [
  {
    group: ['@school/*', '@user/*', '@app/config/*'],
    message: 'Use the current frontend aliases: @mobile-id, @profile, or @shared/config.',
  },
];
export const appLayerPattern = {
  group: ['@app/*'],
  message: 'Feature code must not depend on the app layer.',
};

const featureDeepImportPattern = (currentAlias) => ({
  group: featureAliases.filter((alias) => alias !== currentAlias).map((alias) => `${alias}/*`),
  message:
    'Cross-feature imports must use the feature public entrypoint, for example @auth instead of @auth/...',
});

export const featureBoundaryRule = (currentAlias) => ({
  'no-restricted-imports': [
    'error',
    {
      patterns: [...legacyAliasPatterns, appLayerPattern, featureDeepImportPattern(currentAlias)],
    },
  ],
});
