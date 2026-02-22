import { anyApi } from "convex/server";

export const convexApi = {
  auth: {
    currentUser: anyApi.auth.currentUser,
    usage: anyApi.auth.usage,
    ensureCurrentUser: anyApi.auth.ensureCurrentUser,
  },
  processing: {
    getUploadUrl: anyApi.processing.getUploadUrl,
    createJob: anyApi.processing.createJob,
    getJob: anyApi.processing.getJob,
    getDownloadUrl: anyApi.processing.getDownloadUrl,
  },
  billing: {
    createCheckoutSession: anyApi.billing.createCheckoutSession,
    createPortalSession: anyApi.billing.createPortalSession,
  },
  contact: {
    submitLead: anyApi.contact.submitLead,
  },
};

