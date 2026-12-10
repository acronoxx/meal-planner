// DOM helpers shared by several views.

// True when a pop-up is open: the shortcuts of the calendar are then disabled.
export function isModalOpen(): boolean {
  return document.querySelector(".modal-backdrop") !== null;
}
