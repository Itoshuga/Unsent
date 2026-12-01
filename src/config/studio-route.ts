export const isStudioRoute = (pathname: string) =>
  /^\/(fr|en)\/stories\/[^/]+\/studio\/[^/]+\/?$/.test(pathname);
