import express from "express";
import { aiRouteLimiter, apiLimiter, userRouteLimiter } from "./middlewares/ratelimit.middlewares.js";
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

app.use( express.static( "public" ) )

app.use( morgan( "combined", {
    stream: {
        write: ( message: string ) => logger.info( message.trim() )
    }
} ) )

app.use( "/api/v1", apiLimiter );
app.use( "/api/v1/users", userRouteLimiter );
app.use( "/api/v1/ai", aiRouteLimiter );

app.get( "/", ( req, res ) =>
{
    res.status( 200 ).json( { message: "Server is running!" } );
} )



app.use( "/api/v1/auth", authRouter )
// app.use( "/api/v1/todos", todoRouter )
app.use( "/api/v1/users", userRouter )
app.use( "/api/v1/accounts", accountRouter )
app.use( "/api/v1/transactions", transactionRouter )
// app.use( "/api/v1/ai", aiRouter )

app.use( notFound )

app.use( errorHandler )


export { app };
