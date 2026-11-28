export const routes = [
  {path:'/iam/verify-email',component:()=>import('./views/verify-email/VerifyEmail.vue'),meta:{anonymous:true}},
  {path:'/iam/reset-password',component:()=>import('./views/reset-password/ResetPassword.vue'),meta:{anonymous:true}},
  {
    path: "/iam/recover-password",
    component: () => import("./views/recover-password/RecoverPassword.vue"),
    meta: { anonymous: true },
  },
  {
    path: "/iam/sign-in",
    component: () => import("./views/sign-in/SignIn.vue"),
    meta: { anonymous: true },
  },
  {
    path: "/iam/sign-up",
    component: () => import("./views/sign-up/SignUp.vue"),
    meta: { anonymous: true },
  },
];
