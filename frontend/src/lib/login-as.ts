/** Admin meldet sich als anderer Nutzer an; `ziel=neu` lässt den Server ins neue Frontend weiterleiten. */
export const loginAsHref = (userId: number) => `/fl/${userId}?ziel=neu`;
