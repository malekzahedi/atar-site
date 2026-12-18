"use strict";

function initializeMobileMenu() {
  const toggle = document.querySelector("[data-menu-toggle]");
  const header = toggle?.closest("[data-site-header]");
  const navigation = header?.querySelector("[data-site-nav]");

  if (!navigation?.id || toggle.getAttribute("aria-controls") !== navigation.id) return;

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    header.toggleAttribute("data-menu-open", open);
  }

  setOpen(false);
  header.setAttribute("data-menu-ready", "");
  toggle.hidden = false;

  toggle.addEventListener("click", () => {
    setOpen(!header.hasAttribute("data-menu-open"));
  });

  header.addEventListener("click", (event) => {
    if (event.target.closest("a[href]")) setOpen(false);
  });

  window.matchMedia("(max-width: 760px)").addEventListener("change", (event) => {
    if (!event.matches) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.hasAttribute("data-menu-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
}

function initializeProductTabs(switcher) {
  const tabList = switcher.querySelector("[data-tablist]");
  if (!tabList) return;

  const tabs = Array.from(tabList.querySelectorAll("a[data-tab]"), (link) => {
    const target = link.getAttribute("href");
    const panel = target?.startsWith("#") ? document.getElementById(target.slice(1)) : null;
    return { link, panel };
  });

  const validTabs = tabs.every(({ link, panel }) => (
    link.id && panel?.matches("[data-product-panel]") && switcher.contains(panel)
  ));
  if (!tabs.length || !validTabs) return;

  function showTab(selectedIndex) {
    tabs.forEach(({ link, panel }, index) => {
      const selected = index === selectedIndex;
      link.setAttribute("aria-selected", String(selected));
      link.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    });
  }

  function showAndLinkTab(index) {
    showTab(index);
    const hash = tabs[index].link.hash;
    if (window.location.hash !== hash) {
      window.history.replaceState(window.history.state, "", hash);
    }
  }

  function findHashTab() {
    return tabs.findIndex(({ link }) => link.hash === window.location.hash);
  }

  tabList.setAttribute("role", "tablist");
  tabs.forEach(({ link, panel }, index) => {
    link.setAttribute("role", "tab");
    link.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", link.id);
    panel.tabIndex = 0;

    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      showAndLinkTab(index);
    });

    link.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      let nextIndex;
      switch (event.key) {
        case "ArrowLeft":
          nextIndex = (index + tabs.length - 1) % tabs.length;
          break;
        case "ArrowRight":
          nextIndex = (index + 1) % tabs.length;
          break;
        case "Home":
          nextIndex = 0;
          break;
        case "End":
          nextIndex = tabs.length - 1;
          break;
        case " ":
          nextIndex = index;
          break;
        default:
          return;
      }

      event.preventDefault();
      showAndLinkTab(nextIndex);
      tabs[nextIndex].link.focus();
    });
  });

  const initialIndex = findHashTab();
  showTab(initialIndex === -1 ? 0 : initialIndex);

  window.addEventListener("hashchange", () => {
    const index = findHashTab();
    if (index === -1) return;

    const { panel } = tabs[index];
    const wasHidden = panel.hidden;
    showTab(index);
    if (wasHidden) panel.scrollIntoView();
  });
}

function initializeInquiryForm() {
  const form = document.querySelector("[data-inquiry-form]");
  const endpoint = form?.dataset.inquiryEndpoint?.trim();
  const googleDeployment = /^https:\/\/script\.google\.com\/(?:macros|a\/macros\/[\w.-]+)\/s\/[\w-]+\/exec$/;
  if (!endpoint || !googleDeployment.test(endpoint)) return;

  const emailOptions = document.querySelector("[data-inquiry-email-options]");
  const submitButton = form.querySelector("button[type=submit]");
  const status = form.querySelector("[data-inquiry-status]");
  const purpose = form.elements.namedItem("inquiry_type");
  let submitting = false;

  function selectPurposeFromLink() {
    if (window.location.hash === "#pilot-information") purpose.value = "pilot_information";
    if (window.location.hash === "#talk") purpose.value = "discovery_call";
  }

  selectPurposeFromLink();
  window.addEventListener("hashchange", selectPurposeFromLink);

  form.addEventListener("invalid", (event) => {
    const optionalFields = event.target.closest("details");
    if (optionalFields) optionalFields.open = true;
  }, true);

  form.addEventListener("submit", (event) => {
    if (submitting) {
      event.preventDefault();
      return;
    }

    submitting = true;
    submitButton.disabled = true;
    status.textContent = "Sending your inquiry…";
  });

  window.addEventListener("pageshow", () => {
    submitting = false;
    submitButton.disabled = false;
    status.textContent = "";
  });

  form.action = endpoint;
  form.hidden = false;
  emailOptions.hidden = true;
}

initializeMobileMenu();
document.querySelectorAll("[data-product-tabs]").forEach(initializeProductTabs);
initializeInquiryForm();
