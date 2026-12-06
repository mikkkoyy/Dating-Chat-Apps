import {db} from "../../helpers/db";
import {getServerUserSession} from "../../helpers/getServerUserSession";
import {getPaymentsClientConfig} from "@floot/payments";
import {getOrCreateStripePriceId} from "../../helpers/getOrCreateStripePriceId";
import {createStripeCheckoutSession} from "../../helpers/createStripeCheckoutSession";
import superjson from "superjson";

const packages={
 coins_100_php49_v1:{name:"100 Mingle Coins",coins:100,amount:4900,price:49},
