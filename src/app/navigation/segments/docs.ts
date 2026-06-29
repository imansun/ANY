import { NavigationTree } from "@/@types/navigation";
import { baseNavigationObj } from "../baseNavigation";

const ROOT_DOCS = "/docs";

const path = (root: string, item: string) => `${root}${item}`;

export const docs: NavigationTree = {
  ...baseNavigationObj["docs"],
  type: "root",
  childs: [
    {
      id: "docs.getting-started",
      path: path(ROOT_DOCS, "/getting-started"),
      type: "item",
      title: "Getting Started",
      transKey: "nav.docs.getting-started",
      icon: "docs.getting-started",
    },
    {
      id: "docs.shared-components",
      path: path(ROOT_DOCS, "/shared-components"),
      type: "item",
      title: "Shared Components",
      transKey: "nav.docs.shared-components",
      icon: "docs.shared-components",
    },
    {
      id: "docs.hooks",
      path: path(ROOT_DOCS, "/hooks"),
      type: "item",
      title: "Hooks",
      transKey: "nav.docs.hooks",
      icon: "docs.hooks",
    },
    {
      id: "docs.utils",
      path: path(ROOT_DOCS, "/utils"),
      type: "item",
      title: "Utils",
      transKey: "nav.docs.utils",
      icon: "docs.utils",
    },
    {
      id: "docs.audit-logs",
      path: path(ROOT_DOCS, "/audit-logs"),
      type: "item",
      title: "Audit Logs",
      transKey: "nav.docs.audit-logs",
      icon: "docs.audit-logs",
    },
    {
      id: "docs.help-center",
      path: path(ROOT_DOCS, "/help-center"),
      type: "item",
      title: "Help Center",
      transKey: "nav.docs.help-center",
      icon: "docs.help-center",
    },
    {
      id: "docs.users-permissions",
      path: path(ROOT_DOCS, "/users-permissions"),
      type: "item",
      title: "Users & Permissions",
      transKey: "nav.docs.users-permissions",
      icon: "docs.users-permissions",
    },
    {
      id: "docs.knowledge-base",
      path: path(ROOT_DOCS, "/knowledge-base"),
      type: "item",
      title: "پایگاه دانش",
      transKey: "nav.docs.knowledge-base",
      icon: "docs.knowledge-base",
    },
    {
      id: "docs.search",
      path: path(ROOT_DOCS, "/search"),
      type: "item",
      title: "جستجو",
      transKey: "nav.docs.search",
      icon: "docs.search",
    },
    {
      id: "docs-dividers",
      type: "divider",
    },
    {
      id: "docs.attributions",
      path: path(ROOT_DOCS, "/attributions"),
      type: "item",
      title: "Attributions",
      transKey: "nav.docs.attributions",
      icon: "docs.attributions",
    },
    {
      id: "docs.changelogs",
      path: path(ROOT_DOCS, "/changelogs"),
      type: "item",
      title: "Changelogs",
      transKey: "nav.docs.changelogs",
      icon: "docs.changelogs",
    },
  ],
};
