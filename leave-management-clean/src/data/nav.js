// The sidebar menu of each portal: [label, url-part]. "" is the overview page.
// To add a screen: add a line here and map it in App.jsx.
export const PORTALS = {
  employee: {
    label: "Employee portal",
    nav: [["Overview", ""], ["Apply for leave", "apply"], ["My leave requests", "requests"], ["Leave calendar", "calendar"], ["My profile", "profile"]],
  },
  manager: {
    label: "Manager portal",
    nav: [["Overview", ""], ["Leave approvals", "approvals"], ["My team", "team"], ["Team leave planner", "planner"], ["My leave requests", "requests"], ["Leave calendar", "calendar"], ["My profile", "profile"]],
  },
  admin: {
    label: "Admin portal",
    nav: [["Overview", ""], ["Leave requests", "requests"], ["People directory", "people"], ["Departments", "departments"], ["Leave calendar", "calendar"], ["Settings", "settings"], ["My profile", "profile"]],
  },
};
