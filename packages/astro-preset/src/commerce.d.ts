// Aliases the `commerceRoutes` integration points at the app being built.
declare module "@commerce/kit" {
  export const kit: import("@repo/mayarin").CommerceKit;
}
declare module "@commerce/Layout.astro" {
  const Layout: (props: { title?: string; [slot: string]: unknown }) => unknown;
  export default Layout;
}
