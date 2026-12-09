const DEV_HOST = 'http://192.168.1.45:5000/api';
const HOTSPOT_DEV_HOST = 'http://10.250.108.171:5000/api';
const PROD_API_URL = 'https://dextor-software-backend.vercel.app/api';

const getBaseUrl = () => {
  // return DEV_HOST;
  // return HOTSPOT_DEV_HOST
  return PROD_API_URL;
};

export const API_BASE_URL = getBaseUrl();

export const ENDPOINTS = {
  // Internal team
  LOGIN: `${API_BASE_URL}/auth/login`,
  REGISTER: `${API_BASE_URL}/auth/register`,
  GET_USERS: `${API_BASE_URL}/auth`,
  GET_ASSIGNEES: `${API_BASE_URL}/auth/assignees`,
  GET_USER_DETAILS: (id) => `${API_BASE_URL}/auth/${id}/details`,
  SAVE_PUSH_TOKEN: `${API_BASE_URL}/auth/push-token`,
  REFRESH: `${API_BASE_URL}/auth/refresh`,
  LOGOUT: `${API_BASE_URL}/auth/logout`,
  UPDATE_USER: (id) => `${API_BASE_URL}/auth/${id}`,
  DELETE_USER: (id) => `${API_BASE_URL}/auth/${id}`,
  // Client APIs
  GET_CLIENTS: `${API_BASE_URL}/clients`,
  GET_CLIENT: (id) => `${API_BASE_URL}/clients/${id}`,
  ONBOARD_CLIENT: `${API_BASE_URL}/clients`,
  UPDATE_CLIENT: (id) => `${API_BASE_URL}/clients/${id}`,
  DELETE_CLIENT: (id) => `${API_BASE_URL}/clients/${id}`,
  // Service Apis
  GET_SERVICES: `${API_BASE_URL}/services`,
  ADD_SERVICE: `${API_BASE_URL}/services`,
  UPDATE_SERVICE: (id) => `${API_BASE_URL}/services/${id}`,
  DELETE_SERVICE: (id) => `${API_BASE_URL}/services/${id}`,
  // Quotation Apis
  GET_QUOTATIONS: `${API_BASE_URL}/quotations`,
  NEXT_QUOTATION_NUMBER: (dept = '', svc = '') =>
    `${API_BASE_URL}/quotations/next-number?department=${encodeURIComponent(dept)}&serviceName=${encodeURIComponent(svc)}`,
  CREATE_QUOTATION: `${API_BASE_URL}/quotations`,
  UPLOAD_QUOTATION_PDF: (id) => `${API_BASE_URL}/quotations/${id}/pdf`,
  UPDATE_QUOTATION: (id) => `${API_BASE_URL}/quotations/${id}`,
  UPDATE_QUOTATION_STATUS: (id) => `${API_BASE_URL}/quotations/${id}/status`,
  DELETE_QUOTATION: (id) => `${API_BASE_URL}/quotations/${id}`,
  GET_INVOICES: `${API_BASE_URL}/invoices`,
  NEXT_INVOICE_NUMBER: `${API_BASE_URL}/invoices/next-number`,
  CREATE_INVOICE: `${API_BASE_URL}/invoices`,
  UPDATE_INVOICE: (id) => `${API_BASE_URL}/invoices/${id}`,
  DELETE_INVOICE: (id) => `${API_BASE_URL}/invoices/${id}`,
  GET_RECEIPTS: `${API_BASE_URL}/receipts`,
  NEXT_RECEIPT_NUMBER: `${API_BASE_URL}/receipts/next-number`,
  CREATE_RECEIPT: `${API_BASE_URL}/receipts`,
  UPDATE_RECEIPT: (id) => `${API_BASE_URL}/receipts/${id}`,
  DELETE_RECEIPT: (id) => `${API_BASE_URL}/receipts/${id}`,
  // Pipeline Apis
  GET_PIPELINES: `${API_BASE_URL}/pipelines`,
  CREATE_PIPELINE: `${API_BASE_URL}/pipelines`,
  UPDATE_PIPELINE: (id) => `${API_BASE_URL}/pipelines/${id}`,
  DELETE_PIPELINE: (id) => `${API_BASE_URL}/pipelines/${id}`,
  // Leads Apis
  GET_LEADS: `${API_BASE_URL}/leads`,
  CREATE_LEAD: `${API_BASE_URL}/leads`,
  UPDATE_LEAD: (id) => `${API_BASE_URL}/leads/${id}`,
  CONVERT_LEAD: (id) => `${API_BASE_URL}/leads/${id}/convert`,
  DELETE_LEAD: (id) => `${API_BASE_URL}/leads/${id}`,
  // Report Apis
  GET_REVENUE_REPORT: `${API_BASE_URL}/reports/revenue`,
  GET_OUTSTANDING_REPORT: `${API_BASE_URL}/reports/outstanding`,
  GET_CLIENT_REPORT: `${API_BASE_URL}/reports/clients`,
  GET_PROJECT_MARGIN_REPORT: `${API_BASE_URL}/reports/project-margins`,
  // Project Apis
  GET_PROJECTS: `${API_BASE_URL}/projects`,
  GET_PROJECT_BY_ID: (id) => `${API_BASE_URL}/projects/${id}`,
  CREATE_PROJECT: `${API_BASE_URL}/projects`,
  UPDATE_PROJECT: (id) => `${API_BASE_URL}/projects/${id}`,
  UPDATE_PROJECT_COMPLETION: (id) => `${API_BASE_URL}/projects/${id}/completion`,
  DELETE_PROJECT: (id) => `${API_BASE_URL}/projects/${id}`,
  // Bill Apis
  GET_BILLS: `${API_BASE_URL}/bills`,
  NEXT_BILL_NUMBER: `${API_BASE_URL}/bills/next-number`,
  CREATE_BILL: `${API_BASE_URL}/bills`,
  UPDATE_BILL: (id) => `${API_BASE_URL}/bills/${id}`,
  DELETE_BILL: (id) => `${API_BASE_URL}/bills/${id}`,
  // Project Costs Apis
  GET_PROJECT_COSTS: `${API_BASE_URL}/project-costs`,
  CREATE_PROJECT_COST: `${API_BASE_URL}/project-costs`,
  UPDATE_PROJECT_COST: (id) => `${API_BASE_URL}/project-costs/${id}`,
  DELETE_PROJECT_COST: (id) => `${API_BASE_URL}/project-costs/${id}`,
  // Task Apis
  GET_TASKS: `${API_BASE_URL}/tasks`,
  GET_TASK_BY_ID: (id) => `${API_BASE_URL}/tasks/${id}`,
  CREATE_TASK: `${API_BASE_URL}/tasks`,
  UPDATE_TASK: (id) => `${API_BASE_URL}/tasks/${id}`,
  UPDATE_TASK_STATUS: (id) => `${API_BASE_URL}/tasks/${id}/status`,
  DELETE_TASK: (id) => `${API_BASE_URL}/tasks/${id}`,
  // Payout Apis
  GET_PAYOUTS: `${API_BASE_URL}/payouts`,
  CREATE_PAYOUT: `${API_BASE_URL}/payouts`,
  DELETE_PAYOUT: (id) => `${API_BASE_URL}/payouts/${id}`,
};