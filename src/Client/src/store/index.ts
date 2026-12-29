import {Auth0Client} from "@auth0/auth0-spa-js";
import axios from "axios";
import {inject} from "vue";
import {ActionContext, createLogger, createStore} from "vuex";
import {
    Calendar,
    CalendarDistanceCase,
    DistanceUnitCase,
    DisplayType,
    emptyUserData,
    UserData,
} from "../models/calendar";
import {getSome, isSome, Some} from "../models/fsharp-helpers";
import * as actionTypes from "./action-types";
import * as mutationTypes from "./mutation-types.";

export interface State {
    userData: UserData;
    displayPeriod: number;
    axiosConfig: any;
    loading: Boolean;
}

const state: State = {
    userData: emptyUserData(),
    displayPeriod: 0,
    axiosConfig: null,
    loading: false,
};

const mutations = {
    [mutationTypes.OPEN_DOOR](state: State, day: number) {
        state.userData.calendars[state.displayPeriod]!.doors[
            day - 1
        ].state.Case = "Open";
    },
    [mutationTypes.CLOSE_DOOR](state: State, day: number) {
        state.userData.calendars[state.displayPeriod]!.doors[
            day - 1
        ].state.Case = "Closed";
    },
    [mutationTypes.MARK_DOOR_DONE](state: State, day: number) {
        state.userData.calendars[state.displayPeriod]!.doors[
            day - 1
        ].state.Case = "Done";
    },
    [mutationTypes.SET_DISPLAY_NAME](state: State, displayName: string) {
        state.userData.displayName = Some<string>(displayName);
    },
    [mutationTypes.SET_CALENDAR](state: State, calendar: Calendar) {
        state.userData.calendars[state.displayPeriod] = calendar;
    },
    [mutationTypes.SET_DISTANCE](state: State, distance: CalendarDistanceCase) {
        state.userData.calendars[state.displayPeriod]!.settings.distance = { Case: distance };
    },
    [mutationTypes.SET_DISTANCE_UNIT](state: State, unit: DistanceUnitCase) {
        state.userData.calendars[state.displayPeriod]!.settings.distanceUnit = { Case: unit };
    },
    [mutationTypes.SET_COMPLETION_SHOWN](state: State) {
        state.userData.calendars[state.displayPeriod]!.hasSeenCompletionPopup = true;
    },
    [mutationTypes.SET_AUTH_HEADERS](state: State, config: any) {
        state.axiosConfig = config;
    },
    [mutationTypes.SET_DISPLAY_PERIOD](state: State, period: number) {
        state.displayPeriod = period;
    },
    [mutationTypes.SET_DISPLAY_TYPE](state: State, displayType: DisplayType) {
        state.userData.displayType = {Case: DisplayType[displayType]};
    },
    [mutationTypes.SET_USER_DATA](state: State, userData: UserData) {
        state.userData = userData;
    },
    [mutationTypes.SET_LOADING](state: State, loading: Boolean) {
        state.loading = loading;
    },
};

async function getAxiosConfig(): Promise<any> {
    const auth = inject("Auth") as Auth0Client;
    const token = await auth.getTokenSilently();
    return {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    };
}

const actions = {
    async [actionTypes.OPEN_DOOR](
        context: ActionContext<State, State>,
        day: number
    ) {
        context.commit(mutationTypes.OPEN_DOOR, day);
        await context.dispatch(actionTypes.SET_CALENDAR);
    },
    async [actionTypes.CLOSE_DOOR](
        context: ActionContext<State, State>,
        day: number
    ) {
        context.commit(mutationTypes.CLOSE_DOOR, day);
        await context.dispatch(actionTypes.SET_CALENDAR);
    },
    async [actionTypes.MARK_DOOR_DONE](
        context: ActionContext<State, State>,
        day: number
    ) {
        context.commit(mutationTypes.MARK_DOOR_DONE, day);
        await context.dispatch(actionTypes.SET_CALENDAR);
    },
    async [actionTypes.SET_DISPLAY_NAME](
        context: ActionContext<State, State>,
        displayName: string
    ) {
        context.commit(mutationTypes.SET_DISPLAY_NAME, displayName);
        await context.dispatch(actionTypes.SET_CALENDAR);
    },
    async [actionTypes.SET_DISTANCE](
        context: ActionContext<State, State>,
        distance: CalendarDistanceCase
    ) {
        context.commit(mutationTypes.SET_DISTANCE, distance);
        await context.dispatch(actionTypes.SET_CALENDAR);
    },
    async [actionTypes.SET_DISTANCE_UNIT](
        context: ActionContext<State, State>,
        unit: DistanceUnitCase
    ) {
        context.commit(mutationTypes.SET_DISTANCE_UNIT, unit);
        await context.dispatch(actionTypes.SET_CALENDAR);
    },
    async [actionTypes.SET_COMPLETION_SHOWN](
        context: ActionContext<State, State>
    ) {
        context.commit(mutationTypes.SET_COMPLETION_SHOWN);
        await context.dispatch(actionTypes.SET_CALENDAR);
    },
    async [actionTypes.SET_DISPLAY_TYPE](
        context: ActionContext<State, State>,
        displayType: DisplayType
    ) {
        context.commit(mutationTypes.SET_DISPLAY_TYPE, displayType);
        await context.dispatch(actionTypes.SET_CALENDAR);
    },
    async [actionTypes.GET_AUTH_HEADERS](context: ActionContext<State, State>) {
        context.commit(mutationTypes.SET_AUTH_HEADERS, await getAxiosConfig());
    },
    async [actionTypes.GET_CALENDAR](context: ActionContext<State, State>) {
        if (state.displayPeriod > 0) {
            return;
        }
        context.commit(mutationTypes.SET_LOADING, true);
        await context.dispatch(actionTypes.GET_AUTH_HEADERS);
        const response = await axios.get<UserData>(
            "/api/calendars",
            context.state.axiosConfig
        );
        context.commit(mutationTypes.SET_USER_DATA, response.data);
        context.commit(
            mutationTypes.SET_DISPLAY_PERIOD,
            response.data.latestPeriod
        );
        context.commit(mutationTypes.SET_LOADING, false);
    },
    async [actionTypes.SET_CALENDAR](context: ActionContext<State, State>) {
        await axios.put<UserData>(
            "/api/calendars",
            context.state.userData,
            context.state.axiosConfig
        );
    },
    [actionTypes.SET_DISPLAY_PERIOD](
        context: ActionContext<State, State>,
        period: number
    ) {
        context.commit(mutationTypes.SET_DISPLAY_PERIOD, period);
    },
};

export const store = createStore({
    state,
    mutations,
    actions,
    plugins: import.meta.env.DEV ? [createLogger()] : [],
    getters: {
        displayCalendar: (state: State) => {
            return state.userData.calendars[state.displayPeriod];
        },
        periods: (state: State) => {
            return Object.keys(state.userData.calendars)
                .map((key) => Number(key))
                .sort()
                .reverse();
        },
        displayPeriod: (state: State) => {
            return state.displayPeriod;
        },
        displayType: (state: State) => {
            if(!!state.userData.displayType) {
                return DisplayType[state.userData.displayType.Case as keyof typeof DisplayType];
            }
            return DisplayType.Door;
        },
        displayName: (state: State) => {
            return isSome(state.userData.displayName)
                ? getSome(state.userData.displayName)
                : "";
        },
        latestPeriod: (state: State) => {
            return state.userData.latestPeriod;
        },
    },
});
