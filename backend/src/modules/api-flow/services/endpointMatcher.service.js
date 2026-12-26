function normalizePath(path) {
  if (!path) return "";

  // Remove unresolved template variables
  path = path.replace(/\$\{[^}]*\}/g, "");

  // Extract pathname only from actual HTTP URLs
  if (/^https?:\/\//i.test(path)) {
    try {
      path = new URL(path).pathname;
    } catch {
      return "";
    }
  }

  return path.split("?")[0].replace(/\/+$/, "") || "/";
}

function matchEndpoint(frontendRequest, backendRoute) {
  const sameMethod =
    frontendRequest.method?.toUpperCase() ===
    backendRoute.method?.toUpperCase();

  const samePath = matchDynamicPath(frontendRequest.url, backendRoute.path);
  return sameMethod && samePath;
}
function matchDynamicPath(requestPath, routePath) {
  const requestSegments = normalizePath(requestPath).split("/");
  const routeSegments = normalizePath(routePath).split("/");
  if (requestSegments.length !== routeSegments.length) {
    return false;
  }
  return routeSegments.every((segment, index) => {
    return segment.startsWith(":") || segment === requestSegments[index];
  });
}
function matchEndpoints(frontendRequests, backendRoutes) {
  return frontendRequests.map((frontendRequest) => {
    const matchedRoutes = backendRoutes.filter((backendRoute) =>
      matchEndpoint(frontendRequest, backendRoute),
    );

    return {
      frontendRequest,
      matched: matchedRoutes.length > 0,
      matchedRoutes,
    };
  });
}
export { normalizePath, matchEndpoint, matchDynamicPath, matchEndpoints };
