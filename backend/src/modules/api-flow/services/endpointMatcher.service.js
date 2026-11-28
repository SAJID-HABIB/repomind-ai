function normalizePath(path) {
  if (!path) return "";

  try {
    path = new URL(path).pathname;
  } catch {
    // Keep relative paths unchanged
  }

  return path.split("?")[0].replace(/\/+$/, "") || "/";
}

function matchEndpoint(frontendRequest, backendRoute) {
  const sameMethod =
    frontendRequest.method?.toUpperCase() ===
    backendRoute.method?.toUpperCase();

  const samePath = matchDynamicPath(frontendRequest.url, backendRoute.path);
  console.log("ENDPOINT MATCH:", {
  frontendUrl: frontendRequest.url,
  frontendMethod: frontendRequest.method,
  backendPath: backendRoute.path,
  backendMethod: backendRoute.method,
  samePath,
});

  return sameMethod && samePath;
}
function matchDynamicPath(requestPath, routePath) {
  const requestSegments = normalizePath(requestPath).split("/");
  const routeSegments = normalizePath(routePath).split("/");
  console.log("MATCHING PATHS:", {
  requestPath,
  routePath,
  requestSegments,
  routeSegments,
});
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
