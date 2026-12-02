/**
 * Latest-request guard for panels that load asynchronously. Each open takes a ticket; a slow
 * load paints only if its ticket is still the newest when it resolves. Closing a panel cancels
 * every outstanding ticket, so a late chunk cannot open or paint over the page the visitor chose.
 */
export function createLatestRequest() {
  let newest = 0;
  return {
    begin() { return ++newest; },
    cancel() { newest++; },
    isCurrent(ticket) { return ticket === newest; },
  };
}
