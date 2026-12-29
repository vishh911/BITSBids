// Use separate schemas so the browser suite never bids on the API test's lots.
export function testDatabase(suite) {
  const port = process.env.BITSBIDS_MYSQL_PORT;
  if (port === undefined) {
    return "jdbc:h2:mem:" + suite + ";MODE=MySQL;DATABASE_TO_LOWER=TRUE";
  }
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)
    throw Error("Set BITSBIDS_MYSQL_PORT to a local MySQL port.");
  if (
    !process.env.SPRING_DATASOURCE_USERNAME ||
    !process.env.SPRING_DATASOURCE_PASSWORD
  )
    throw Error(
      "Set SPRING_DATASOURCE_USERNAME and SPRING_DATASOURCE_PASSWORD for the MySQL tests.",
    );
  return `jdbc:mysql://127.0.0.1:${port}/bitsbids_${suite}_test`;
}

export async function waitForMarket(server, root) {
  for (let i = 0; i < 240; i++) {
    if (server.exitCode !== null || server.signalCode)
      throw Error("Test server stopped before it was ready");
    const state = await fetch(root + "/api", {
      signal: AbortSignal.timeout(2000),
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (state?.lots?.length >= 6) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw Error("Auction data unavailable at " + root + " after startup");
}
