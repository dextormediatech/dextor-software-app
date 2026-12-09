export const NAV_PAGES = [
  { key: 'dashboard', label: 'Dashboard' },
  {
    key: 'management',
    label: 'Management',
    children: [
      { key: 'employees', label: 'Team' },
      { key: 'clients', label: 'Clients' },
      { key: 'leads', label: 'Leads' },
    ],
  },
  { key: 'pipelines', label: 'Pipelines' },
  {
    key: 'projects_hub',
    label: 'Projects',
    children: [
      { key: 'projects', label: 'Projects' },
      { key: 'project_costs', label: 'Cost' },
    ],
  },
  { key: 'tasks', label: 'Tasks' },
  { key: 'bills', label: 'Vendor Bills' },
  {
    key: 'documentation',
    label: 'Docs & Billing',
    children: [
      { key: 'documentation_quotations', label: 'Quotation' },
      { key: 'documentation_invoice', label: 'Invoice' },
      { key: 'documentation_receipts', label: 'Receipts' },
      { key: 'documentation_memorandums', label: 'Memo' },
    ],
  },
  {
    key: 'reports',
    label: 'Reports',
    children: [
      { key: 'reports_sales', label: 'Revenue' },
      { key: 'reports_clients', label: 'Outstanding' },
      { key: 'reports_client_report', label: 'Client Report' },
      { key: 'reports_project_margins', label: 'Margins' },
    ],
  },
  {
    key: 'settings',
    label: 'Settings',
    children: [
      { key: 'settings_services', label: 'Services' },
      { key: 'settings_departments', label: 'Departments' },
    ],
  },
];

export const DEFAULT_STAFF_NAV = {
  dashboard: true,
  tasks: true,
};

const PARENT_BY_CHILD = {};
const CHILDREN_BY_PARENT = {};
for (const page of NAV_PAGES) {
  if (Array.isArray(page.children)) {
    CHILDREN_BY_PARENT[page.key] = page.children.map((c) => c.key);
    for (const child of page.children) {
      PARENT_BY_CHILD[child.key] = page.key;
    }
  }
}

export function buildAllNavPermissions(enabled = true) {
  const map = {};
  for (const p of NAV_PAGES) {
    map[p.key] = enabled;
    if (Array.isArray(p.children)) {
      for (const c of p.children) {
        map[c.key] = enabled;
      }
    }
  }
  return map;
}

export function hasPageAccess(user, pageKey) {
  if (!user) return false;
  if (user.role === 'owner') return true;

  const nav = user.nav_json && typeof user.nav_json === 'object' ? user.nav_json : null;
  if (!nav) {
    return pageKey === 'dashboard';
  }

  // If pageKey is a parent with children, grant access if parent OR any child is true
  const children = CHILDREN_BY_PARENT[pageKey];
  if (children) {
    if (children.some((ck) => nav[ck] === true)) return true;
    const hasExplicitChild = children.some((ck) => ck in nav);
    if (!hasExplicitChild) return Boolean(nav[pageKey]);
    return false;
  }

  // If pageKey is a child, check child directly; fallback to parent only if no child keys exist
  const parentKey = PARENT_BY_CHILD[pageKey];
  if (parentKey) {
    if (nav[pageKey] === true) return true;
    if (nav[pageKey] === false) return false;
    const siblings = CHILDREN_BY_PARENT[parentKey] || [];
    const hasExplicitChild = siblings.some((ck) => ck in nav);
    if (!hasExplicitChild) return Boolean(nav[parentKey]);
    return false;
  }

  return Boolean(nav[pageKey]);
}

export function getFirstAllowedRoute(user, items) {
  for (const item of items) {
    if (hasPageAccess(user, item.permKey)) {
      return item.route;
    }
  }
  return items[0]?.route || null;
}
