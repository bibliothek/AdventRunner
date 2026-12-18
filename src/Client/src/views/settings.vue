<template>
    <div class="my-4 md:my-8 max-w-xl">
        <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-ink-800 mb-4 sm:mb-6">Settings</h1>
        <div class="rounded-3xl border border-ink-100 bg-ink-50 p-4 sm:p-6 flex flex-col gap-6">

            <div class="form-control">
                <label class="label pt-0" for="settings-display-name">
                    <span class="text-xs font-semibold uppercase tracking-widest text-ink-400">Display name</span>
                </label>
                <div class="flex items-center gap-3">
                    <input id="settings-display-name" type="text" @keydown="displayNameKeyDown" placeholder="Your name"
                        class="input input-bordered border-ink-100 rounded-xl bg-white w-full max-w-xs" v-model="displayName" />
                    <font-awesome-icon icon="fa-solid fa-spinner" class="animate-spin text-ink-400"
                        v-if="displayNameIcon === DisplayNameIcon.Processing" />
                    <font-awesome-icon icon="far fa-check-square" class="text-primary"
                        v-if="displayNameIcon === DisplayNameIcon.Done" />
                </div>
            </div>
            <div class="form-control">
                <label class="label pt-0" for="settings-distance">
                    <span class="text-xs font-semibold uppercase tracking-widest text-ink-400">Distance</span>
                </label>
                <select id="settings-distance" class="select select-bordered border-ink-100 rounded-xl bg-white w-full max-w-xs"
                    v-model="selectedDistance">
                    <option value="Full">300 km - The Full Advent</option>
                    <option value="Half">150 km - Half Advent</option>
                    <option value="Double">600 km - The Double</option>
                    <option value="FullImperial">300 miles - The Full Imperial Advent</option>
                    <option value="HalfImperial">150 miles - Half Imperial Advent</option>
                </select>
            </div>
            <div class="form-control">
                <label class="label pt-0" id="settings-unit">
                    <span class="text-xs font-semibold uppercase tracking-widest text-ink-400">Unit</span>
                </label>
                <div class="flex gap-1 p-1 rounded-xl border border-ink-100 bg-white w-full max-w-xs" role="group"
                    aria-labelledby="settings-unit">
                    <button type="button" class="flex-1 rounded-lg py-2 font-semibold transition-colors"
                        :class="selectedUnit === 'Km' ? 'bg-primary text-primary-content' : 'text-ink-600 hover:bg-ink-50'"
                        :aria-pressed="selectedUnit === 'Km'" @click="selectedUnit = 'Km'">km</button>
                    <button type="button" class="flex-1 rounded-lg py-2 font-semibold transition-colors"
                        :class="selectedUnit === 'Mi' ? 'bg-primary text-primary-content' : 'text-ink-600 hover:bg-ink-50'"
                        :aria-pressed="selectedUnit === 'Mi'" @click="selectedUnit = 'Mi'">miles</button>
                </div>
            </div>
            <div class="form-control">
                <label class="label pt-0" for="settings-display-mode">
                    <span class="text-xs font-semibold uppercase tracking-widest text-ink-400">Display mode</span>
                </label>
                <select id="settings-display-mode" class="select select-bordered border-ink-100 rounded-xl bg-white w-full max-w-xs"
                    v-model="displayType">
                    <option value="1">Doors</option>
                    <option value="0">Calendar</option>
                </select>
            </div>
        </div>
    </div>
</template>

<script lang="ts">
import * as actionTypes from '../store/action-types';
import {
    defineComponent,
} from "@vue/runtime-core";
import { CalendarDistanceCase, DisplayType, DistanceUnitCase, distanceUnit } from '../models/calendar';

const inputDebounceInMs = 300;

enum DisplayNameIcon {
    None,
    Processing,
    Done,
}

export default defineComponent({
    name: "SettingsComponent",
    data() {
        return {
            typingTimerValue: setTimeout(() => { }, 0),
            typingTimerIcon: setTimeout(() => { }, 0),
            displayNameIcon: DisplayNameIcon.None,
            DisplayNameIcon
        }
    },
    computed: {
        selectedDistance: {
            get() {
                return this.$store.getters.displayCalendar.settings.distance?.Case ?? "Full";
            },
            set(value: CalendarDistanceCase) {
                this.$store.dispatch(actionTypes.SET_DISTANCE, value)
            }
        },
        selectedUnit: {
            get(): DistanceUnitCase {
                return distanceUnit(this.$store.getters.displayCalendar.settings);
            },
            set(value: DistanceUnitCase) {
                this.$store.dispatch(actionTypes.SET_DISTANCE_UNIT, value)
            }
        },
        displayType: {
            get() {
                return this.$store.getters.displayType;
            },
            set(value: DisplayType) {
                this.$store.dispatch(actionTypes.SET_DISPLAY_TYPE, value);
            }
        },
        displayName: {
            get() {
                return this.$store.getters.displayName;
            },
            set(val: string) {
                clearTimeout(this.typingTimerValue);
                this.typingTimerValue = setTimeout(() => {
                    this.$store.dispatch(actionTypes.SET_DISPLAY_NAME, val)
                }, inputDebounceInMs);

            }
        },

    },
    methods: {
        displayNameKeyDown() {
            clearTimeout(this.typingTimerIcon);
            this.displayNameIcon = DisplayNameIcon.Processing;
            this.typingTimerIcon = setTimeout(() => {
                this.displayNameIcon = DisplayNameIcon.Done;
                this.typingTimerIcon = setTimeout(() => {
                    this.displayNameIcon = DisplayNameIcon.None;
                }, 1000);
            }, inputDebounceInMs);
        }

    },
    mounted() {
        this.$store.dispatch(actionTypes.GET_CALENDAR)
    }
})

</script>