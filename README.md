# BITSBids

A campus auction board for selling a bike, finding a secondhand textbook or bidding on a pair of headphones. Students can post photos, follow an auction and arrange pickup in a private chat.

![Desktop auction board with live prices and countdowns for items near the library, clock tower and rotunda](docs/desktop.png)

## Run it locally

Use JDK 21, Maven 3.9 and Node.js 24. Spring Boot serves the React build and the API on the same port.

```sh
git clone https://github.com/vishh911/BITSBids.git
cd BITSBids
npm ci
npm run build
mvn package
java -jar target/bitsbids-1.0.jar
```

Open [localhost:8080](http://127.0.0.1:8080). The first run creates an H2 database in `data/` and adds six sample auctions. Listings marked **Demo** accept bids, but their sellers are offline.

## Try a one-minute auction

<img align="right" src="docs/mobile.png" width="208" alt="The auction board on a phone">

1. Choose **Sign in → Create account**. Select **List item**, add a pickup spot and choose the one-minute duration.
2. Open a private browser window and register a second handle. Find the listing, save it and place a bid.
3. Watch the seller’s window update. Send a message from the buyer’s account and reply from **Selling**.
4. Check **My bids** after the timer expires to see who won.

The first bid can match the opening price. Each later bid must raise it by at least ₹10. The seller and the current leader can’t bid. A bid with fewer than 30 seconds left gives everyone 30 seconds to respond.

<br clear="right">

## When two bids arrive together

Suppose two students each offer ₹500 for the same item. The first transaction locks the listing row, checks the deadline and records the bid. The second waits for the lock, reads the updated price and rejects the duplicate offer. The next minimum is ₹510.

[Market.java](src/main/java/campus/Market.java) handles the transaction in Spring JDBC. After commit, the server sends a WebSocket notification. Each browser fetches its own view, including only the chat threads that account can access. A 30-second poll catches missed updates.

## Tests

Build the JAR first. Each suite starts its own server and uses in-memory H2 by default. Leave ports 18187 and 18188 free.

| Command | Coverage |
| --- | --- |
| `npm test` | Simultaneous bids, minimum increments, seller restrictions, saved listings, chat privacy and WebSocket delivery |
| `CLOCK_TEST=1 npm test` | Also checks the deadline extension and rejection after closing. Takes about 75 seconds. |
| `npm run test:browser` | Desktop and mobile signup, photo upload, bidding and private chat. Signs back in to check the watchlist, bids and messages. |

The browser suite uses bundled Chromium on Linux. Set `CHROME` to a local Chrome executable to use another installation. Run `UPDATE_SCREENSHOTS=1 npm run test:browser` to replace the screenshots in `docs/`.

## MySQL 8.4

For a persistent local market, create a database named `bitsbids` and grant a local account access to it. Set the credentials in your shell and start the same JAR.

```sh
export SPRING_DATASOURCE_USERNAME=auction
read -rs SPRING_DATASOURCE_PASSWORD
export SPRING_DATASOURCE_PASSWORD
SPRING_DATASOURCE_URL=jdbc:mysql://127.0.0.1:3306/bitsbids java -jar target/bitsbids-1.0.jar
```

For tests, give a test account access to two **empty, disposable** databases. The API tests use `bitsbids_api_test` and the browser tests use `bitsbids_browser_test`. Use the same credential variables with your test account. Create the databases before running the suites.

```sql
CREATE DATABASE bitsbids_api_test;
CREATE DATABASE bitsbids_browser_test;
```

```sh
BITSBIDS_MYSQL_PORT=3306 CLOCK_TEST=1 npm test
BITSBIDS_MYSQL_PORT=3306 npm run test:browser
```

The tests leave records in MySQL so you can inspect them. Start with fresh test databases for each run. The server creates tables and seeds the sample auctions on first use.

## Scope

This is a single-server demo. Use test credentials. Handles and bids are visible to other users. There’s no campus identity verification or payment processing. The app reloads the full catalog with each update, so a larger deployment would need pagination and separate image storage.

Tested locally with H2 and MySQL Community Server 8.4.13.

## Credits

The feature lists in Dhairya Luthra’s [auction app](https://github.com/dhairya8luthra/BitsBidsAuctionApp) and [backend](https://github.com/dhairya8luthra/BitsBidsbackendv2) informed the project. BITSBids has its own implementation and illustrations. [Third-party notices](notices/) cover the bundled fonts, icons and frontend libraries.
