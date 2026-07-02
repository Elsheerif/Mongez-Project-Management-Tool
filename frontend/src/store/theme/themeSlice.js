import { createSlice } from "@reduxjs/toolkit";
import { DEFAULT_THEME_MODE, THEME_STORAGE_KEY, getStoredThemeMode } from "../../lib/themeMode";

const initialState = {
    mode: getStoredThemeMode(),
};

const themeSlice = createSlice({
    name: "theme",
    initialState,
    reducers: {
        toggleTheme: (state) => {
            state.mode = state.mode === DEFAULT_THEME_MODE ? "dark" : DEFAULT_THEME_MODE;
            localStorage.setItem(THEME_STORAGE_KEY, state.mode);
        },

        setTheme: (state, action) => {
            state.mode = action.payload;
            localStorage.setItem(THEME_STORAGE_KEY, state.mode);
        },
    },
});

export const { toggleTheme, setTheme } = themeSlice.actions;

export default themeSlice.reducer;
