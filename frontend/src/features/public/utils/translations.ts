export type Lang = "en" | "hi" | "mr";

export type TranslationKey =
  | "nav.home"
  | "nav.transparency"
  | "nav.issues"
  | "nav.fileComplaint"
  | "nav.trackComplaint"
  | "hero.headline"
  | "hero.subheadline"
  | "hero.fileBtn"
  | "hero.trackBtn"
  | "hero.transparencyBtn"
  | "howItWorks.title"
  | "features.title"
  | "channels.title"
  | "faq.title"
  | "footer.disclaimer"
  | "status.open"
  | "status.inProgress"
  | "status.resolved"
  | "status.closed"
  | "filters.search"
  | "filters.category"
  | "filters.department"
  | "filters.area"
  | "filters.status"
  | "filters.clearAll"
  | "loading"
  | "error.generic"
  | "empty.issues";

export const translations: Record<Lang, Record<TranslationKey, string>> = {
  en: {
    "nav.home": "Home",
    "nav.transparency": "Transparency",
    "nav.issues": "Public Issues",
    "nav.fileComplaint": "File a Grievance",
    "nav.trackComplaint": "Track Grievance",
    "hero.headline": "Your concerns. Our collective responsibility.",
    "hero.subheadline":
      "Report civic issues, track their progress and explore how an intelligent grievance management system supports faster and more transparent resolution.",
    "hero.fileBtn": "File a Grievance",
    "hero.trackBtn": "Track Your Grievance",
    "hero.transparencyBtn": "Explore Public Transparency",
    "howItWorks.title": "How it works",
    "features.title": "Platform features",
    "channels.title": "Reporting channels",
    "faq.title": "Frequently asked questions",
    "footer.disclaimer":
      "CivicResolve AI — HackFusion 4.0 Prototype. Not an official government service. Synthetic demonstration data only.",
    "status.open": "Open",
    "status.inProgress": "In Progress",
    "status.resolved": "Resolved",
    "status.closed": "Closed",
    "filters.search": "Search",
    "filters.category": "Category",
    "filters.department": "Department",
    "filters.area": "Broad Area",
    "filters.status": "Status",
    "filters.clearAll": "Clear filters",
    loading: "Loading…",
    "error.generic": "Failed to load data. Please try again.",
    "empty.issues": "No public issues match your filters.",
  },
  hi: {
    "nav.home": "होम",
    "nav.transparency": "पारदर्शिता",
    "nav.issues": "सार्वजनिक मुद्दे",
    "nav.fileComplaint": "शिकायत दर्ज करें",
    "nav.trackComplaint": "शिकायत ट्रैक करें",
    "hero.headline": "आपकी चिंताएं। हमारी साझा जिम्मेदारी।",
    "hero.subheadline": "नागरिक समस्याओं की रिपोर्ट करें, उनकी प्रगति ट्रैक करें।",
    "hero.fileBtn": "शिकायत दर्ज करें",
    "hero.trackBtn": "अपनी शिकायत ट्रैक करें",
    "hero.transparencyBtn": "सार्वजनिक पारदर्शिता देखें",
    "howItWorks.title": "यह कैसे काम करता है",
    "features.title": "प्लेटफॉर्म की विशेषताएं",
    "channels.title": "रिपोर्टिंग चैनल",
    "faq.title": "सामान्य प्रश्न",
    "footer.disclaimer":
      "CivicResolve AI — HackFusion 4.0 प्रोटोटाइप। यह कोई सरकारी सेवा नहीं है।",
    "status.open": "खुला",
    "status.inProgress": "प्रगति में",
    "status.resolved": "हल हुआ",
    "status.closed": "बंद",
    "filters.search": "खोजें",
    "filters.category": "श्रेणी",
    "filters.department": "विभाग",
    "filters.area": "क्षेत्र",
    "filters.status": "स्थिति",
    "filters.clearAll": "फ़िल्टर साफ़ करें",
    loading: "लोड हो रहा है…",
    "error.generic": "डेटा लोड करने में विफल। कृपया पुनः प्रयास करें।",
    "empty.issues": "आपके फ़िल्टर से कोई सार्वजनिक मुद्दे मेल नहीं खाते।",
  },
  mr: {
    "nav.home": "मुख्यपृष्ठ",
    "nav.transparency": "पारदर्शकता",
    "nav.issues": "सार्वजनिक समस्या",
    "nav.fileComplaint": "तक्रार नोंदवा",
    "nav.trackComplaint": "तक्रार ट्रॅक करा",
    "hero.headline": "तुमच्या तक्रारी. आपली सामूहिक जबाबदारी.",
    "hero.subheadline":
      "नागरी समस्या नोंदवा, त्यांची प्रगती ट्रॅक करा आणि पारदर्शी निराकरण अनुभवा।",
    "hero.fileBtn": "तक्रार नोंदवा",
    "hero.trackBtn": "तुमची तक्रार ट्रॅक करा",
    "hero.transparencyBtn": "सार्वजनिक पारदर्शकता पहा",
    "howItWorks.title": "हे कसे कार्य करते",
    "features.title": "प्लॅटफॉर्म वैशिष्ट्ये",
    "channels.title": "नोंदणी माध्यमे",
    "faq.title": "वारंवार विचारले जाणारे प्रश्न",
    "footer.disclaimer":
      "CivicResolve AI — HackFusion 4.0 प्रोटोटाइप. हे कोणतीही अधिकृत शासकीय सेवा नाही.",
    "status.open": "उघडे",
    "status.inProgress": "प्रगतीपथावर",
    "status.resolved": "निराकरण झाले",
    "status.closed": "बंद",
    "filters.search": "शोधा",
    "filters.category": "श्रेणी",
    "filters.department": "विभाग",
    "filters.area": "क्षेत्र",
    "filters.status": "स्थिती",
    "filters.clearAll": "फिल्टर साफ करा",
    loading: "लोड होत आहे…",
    "error.generic": "डेटा लोड करण्यात अयशस्वी. कृपया पुन्हा प्रयत्न करा.",
    "empty.issues": "तुमच्या फिल्टरशी कोणतीही सार्वजनिक समस्या जुळत नाही.",
  },
};
