export const isStudioRoute = (pathname: string) =>
  /^\/(fr|en)\/stories\/[^/]+\/(?:studio\/[^/]+|player)\/?$/.test(pathname);
