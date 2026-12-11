/**
 * A slider's value and state as assistive tech reads them. The thumb is a
 * native range input, whose value, `disabled` and place in the tab order the
 * browser exposes without ARIA attributes.
 */
export const valueNow = (element: HTMLElement) => Number((element as HTMLInputElement).value);

export const isDisabled = (element: HTMLElement) => (element as HTMLInputElement).disabled;

export const inTabOrder = (element: HTMLElement) => element.tabIndex >= 0 && !(element as HTMLInputElement).disabled;
