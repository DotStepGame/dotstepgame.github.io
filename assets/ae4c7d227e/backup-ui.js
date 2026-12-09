import { backupSummary, createBackup, encodeBackupCode, importBackup, maxBackupSize, parseBackup, undoBackupImport } from "./backup.js";
import { importPredecessor } from "./engine.js";

const feedbackKey = "dotstep:backup-feedback";

export function bindBackup(dialog, copy, language) {
  const within = selector => dialog.querySelector(selector);
  const input = within("[data-backup-file-input]");
  const code = within("[data-backup-text]");
  const status = within("[data-backup-status]");
  const review = within("[data-backup-review]");
  const merge = within('[name="backup-mode"][value="merge"]');
  const undoArea = within("[data-backup-undo-area]");
  const undo = within("[data-backup-undo]");
  const undoConfirm = within("#backup-undo-confirm");
  let incoming;
  let reading = 0;

  function message(value = "", error = false) {
    status.textContent = value;
    status.hidden = !value;
    status.toggleAttribute("data-error", error);
  }

  function cancelReview() {
    incoming = undefined;
    review.hidden = true;
    merge.checked = true;
  }

  function showReview(value) {
    incoming = parseBackup(value);
    const { solved, started, checkpoints, dailySolved } = backupSummary(incoming);
    within("[data-backup-counts]").textContent = copy.counts(solved, started, checkpoints, dailySolved);
    review.hidden = false;
    merge.focus();
  }

  function syncUndo() {
    undoArea.hidden = !importPredecessor();
    undoConfirm.hidden = true;
    undo.setAttribute("aria-expanded", "false");
  }

  function refreshPage(feedback) {
    try { sessionStorage.setItem(feedbackKey, feedback); } catch {}
    location.reload();
  }

  within("[data-backup-export]").addEventListener("click", () => {
    try {
      const backup = createBackup(language);
      const file = new Blob([JSON.stringify(backup)], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "DotStep-" + backup.exportedAt.slice(0, 10) + ".dotstep";
      dialog.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      message(copy.downloaded);
    } catch {
      message(copy.failed, true);
    }
  });

  within("[data-backup-file]").addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    const request = ++reading;
    cancelReview();
    message();
    try {
      if (file.size > maxBackupSize) throw new Error("Backup exceeds size limit");
      const value = await file.text();
      if (reading === request) showReview(value);
    } catch {
      if (reading === request) message(copy.invalid, true);
    }
  });

  within("[data-backup-copy]").addEventListener("click", async () => {
    ++reading;
    cancelReview();
    try {
      code.value = encodeBackupCode(createBackup(language));
    } catch {
      message(copy.failed, true);
      return;
    }
    try {
      await navigator.clipboard.writeText(code.value);
      message(copy.copied);
    } catch {
      code.focus();
      code.select();
      message(copy.select);
    }
  });

  within("[data-backup-read]").addEventListener("click", () => {
    ++reading;
    cancelReview();
    message();
    try {
      showReview(code.value);
    } catch {
      message(copy.invalid, true);
    }
  });
  code.addEventListener("input", () => {
    ++reading;
    cancelReview();
    message();
  });

  within("[data-backup-cancel]").addEventListener("click", () => {
    cancelReview();
    within("[data-backup-file]").focus();
  });
  within("[data-backup-apply]").addEventListener("click", () => {
    if (!incoming) return;
    try {
      importBackup(incoming, within("[name='backup-mode']:checked").value, language);
    } catch {
      message(copy.failed, true);
      return;
    }
    cancelReview();
    refreshPage("imported");
  });

  undo.addEventListener("click", () => {
    const open = undoConfirm.hidden;
    undoConfirm.hidden = !open;
    undo.setAttribute("aria-expanded", String(open));
  });
  within("[data-backup-revert]").addEventListener("click", () => {
    try {
      if (undoBackupImport()) refreshPage("reverted");
      else syncUndo();
    } catch {
      message(copy.failed, true);
    }
  });

  dialog.addEventListener("close", () => {
    ++reading;
    cancelReview();
    code.value = "";
    within("[data-backup-code]").open = false;
    message();
  });

  return {
    syncUndo,
    resume() {
      let feedback;
      try {
        feedback = sessionStorage.getItem(feedbackKey);
        sessionStorage.removeItem(feedbackKey);
      } catch {
        return;
      }
      if (feedback !== "imported" && feedback !== "reverted") return;
      dialog.showModal();
      syncUndo();
      message(copy[feedback]);
    },
  };
}
