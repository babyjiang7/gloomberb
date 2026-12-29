# AI suggestion dispatch replay

Use a clean source checkout with project dependencies and desktop SDK set up. Copy reproduce.ts into its root, then run `bun reproduce.ts > actual.json`. The two reference outputs use Bun 1.4.4.

- main.json is from e4222ab06a32c69262efcf47ed85bc5c0d946c1a.
- with-3671.json is from the local merge tree f427dd565d553c8df0f8ef751bf769ed66a4ab58 of that revision and 41bca16f5da7d3b273f15a3856a4671f968fb234.
- cases.csv lists 24 candidates per tree. A blank argument on a dispatched call indicates an absent argument. Filtered rows have no dispatch.
- Each output contains four separate resolver controls using synthetic saved tickers. The intercepted command and the resolver control are separate observations. No real watchlist or position is modified.

The script uses a React server render to obtain the selection hook. It mirrors the zh-CN root filter condition from surface/index.tsx and uses synthetic service answers. A live account and an AI response are unnecessary. The query beginning with 怎么 is a question. The other two queries express a request to add a security.
