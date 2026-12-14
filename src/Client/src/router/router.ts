import { createRouter, createWebHashHistory } from "vue-router";
import { Auth0 } from "../auth";
import calendar from "../views/calendar.vue";
import settings from "../views/settings.vue";
import welcome from "../views/welcome.vue";
import home from "../views/home.vue";

const routes = [
    { path: "/calendar", component: calendar, beforeEnter: Auth0.routeGuard },
    { path: "/settings", component: settings, beforeEnter: Auth0.routeGuard },
    { path: "/welcome", component: welcome },
    { path: "/", component: home },
];

const router = createRouter({
    // Pass an explicit base: without one, vue-router builds it from
    // location.pathname + location.search, which would bake the Auth0
    // ?code=&state= callback params into every subsequent navigation.
    history: createWebHashHistory("/"),
    routes,
});

export default router;
