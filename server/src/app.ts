import express from "express";
import { apiLimiter, userRouteLimiter } from "./middlewares/ratelimit.middlewares.js";
import compression from "compression"
import helmet from "helmet"
import requestIp from "request-ip"
import { requestLogger } from "./middlewares/req_log.middlewares.js";
import { notFound } from "./middlewares/notfound.middlewares.js";
import { errorHandler } from "./middlewares/global.middlewares.js";
import morgan from "morgan";
import { logger } from "./utils/logger.js";
import { authRouter } from "./routes/auth.routes.js";
import { userRouter } from "./routes/user.routes.js";
import { categoryRouter } from "./routes/category.routes.js";
import { budgetRouter } from "./routes/budget.routes.js";
import { analyticsRouter } from "./routes/analytics.routes.js";
import { reportRouter } from "./routes/report.routes.js";
import { aiRouter } from "./ai/ai.routes.js";
import { metricsMiddleware } from "./observability/metrics.js";
import { tracingMiddleware } from "./observability/tracing.js";
import { accountRouter } from "./routes/account.routes.js";
import { transactionRouter } from "./routes/transaction.routes.js";
import "./jobs/workers.jobs.js"
const app = express();

app.set( "trust proxy", 1 ); 
app.use( helmet() )

app.use( express.json( { limit: "30kb" } ) )

app.use( express.urlencoded( { extended: true, limit: "30kb" } ) )
app.use( compression() )
app.use( requestIp.mw() )
app.use( requestLogger )
app.use( tracingMiddleware )
app.use( metricsMiddleware )

app.use( express.static( "public" ) )

morgan.token(
    "url",
    ( req ) => process.env.NODE_ENV === "production" ? req.originalUrl : req.path,
);
app.use( morgan( "combined", {
    stream: {
        write: ( message: string ) => logger.info( message.trim() )
    }
} ) )

app.use( "/api/v1", apiLimiter );
app.use( "/api/v1/users", userRouteLimiter );

app.get( "/", ( req, res ) =>
{
    res.status( 200 ).json( { message: "Server is running!" } );
} )



app.use( "/api/v1/auth", authRouter )
app.use( "/api/v1/users", userRouter )
app.use( "/api/v1/accounts", accountRouter )
app.use( "/api/v1/transactions", transactionRouter )
app.use( "/api/v1/categories", categoryRouter )
app.use( "/api/v1/budgets", budgetRouter )
app.use( "/api/v1/analytics", analyticsRouter )
app.use( "/api/v1/reports", reportRouter )
app.use( "/api/v1/ai", aiRouter )


app.use( notFound )

app.use( errorHandler )


export { app };
