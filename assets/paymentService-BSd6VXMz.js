import{M as t,d as a}from"./index-D6k6YgC5.js";const m={list:(e={})=>t("getPayments",e),create:e=>t("savePayment",{...e,idempotencyKey:a("PAY")}),verify:e=>t("verifyPayment",e)};export{m as p};
