import { NextResponse, type NextRequest } from "next/server";

const STRATEGY_HOST_PREFIX = "strategy.";
const DAVID_HOST_PREFIX = "david.";
const LISTICLE_HOST_PREFIX = "listicle.";
const DENNIS_HOST_PREFIX = "dennis.";

// strategy.<domain>/<slug> is served from the private /strategy/<slug> route.
// The route is not reachable on any other host.
// david.<domain> is David's public Upwork portfolio, served from /david.
// dennis.<domain> is Dennis's public Klaviyo email marketer portfolio: one self contained
// static page in public/dennis-site. "/" serves its index.html and /assets/* its photos
// (the page's own code only accepts photos under assets/). Anything else is a 404, so the
// main site's pages are never reachable on this host.
// listicle.<domain>/<slug> is a private advertorial/listicle pitch artifact,
// served from /listicle/<slug>, same noindex treatment as strategy.
export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const { pathname } = request.nextUrl;

  if (host.startsWith(DENNIS_HOST_PREFIX)) {
    const url = request.nextUrl.clone();
    if (pathname === "/" || pathname === "/index.html") {
      url.pathname = "/dennis-site/index.html";
      return NextResponse.rewrite(url);
    }
    if (pathname.startsWith("/assets/")) {
      url.pathname = `/dennis-site${pathname}`;
      return NextResponse.rewrite(url);
    }
    if (pathname === "/robots.txt" || pathname === "/favicon.ico" || pathname.startsWith("/dennis-site/")) {
      return NextResponse.next();
    }
    return new NextResponse("Not found", { status: 404 });
  }

  if (host.startsWith(DAVID_HOST_PREFIX)) {
    // Let public assets (logos, screenshots, favicon) through untouched.
    if (/\.[a-z0-9]+$/i.test(pathname) && pathname !== "/robots.txt") {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = `/david${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }

  if (host.startsWith(LISTICLE_HOST_PREFIX)) {
    // Let public assets (logos, screenshots, favicon) through untouched.
    if (/\.[a-z0-9]+$/i.test(pathname) && pathname !== "/robots.txt") {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = `/listicle${pathname === "/" ? "" : pathname}`;
    const response = NextResponse.rewrite(url);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  if (!host.startsWith(STRATEGY_HOST_PREFIX)) {
    if (pathname === "/strategy" || pathname.startsWith("/strategy/")) {
      return new NextResponse("Not found", { status: 404 });
    }
    if (pathname === "/david" || pathname.startsWith("/david/")) {
      return new NextResponse("Not found", { status: 404 });
    }
    if (pathname === "/listicle" || pathname.startsWith("/listicle/")) {
      return new NextResponse("Not found", { status: 404 });
    }
    return NextResponse.next();
  }

  // Let public assets (logos, screenshots, favicon) through untouched.
  if (/\.[a-z0-9]+$/i.test(pathname) && pathname !== "/robots.txt") {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `/strategy${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.rewrite(url);
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api|studio).*)"],
};
