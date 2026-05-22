import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { hcpApi } from '../api/client';

export const fetchHCPs = createAsyncThunk('hcps/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const res = await hcpApi.list();
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.detail || err.message);
  }
});

export const createHCP = createAsyncThunk('hcps/create', async (data, { rejectWithValue }) => {
  try {
    const res = await hcpApi.create(data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.detail || err.message);
  }
});

const hcpSlice = createSlice({
  name: 'hcps',
  initialState: { list: [], selected: null, loading: false, error: null },
  reducers: {
    selectHCP: (state, action) => {
      state.selected = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHCPs.pending,   (state) => { state.loading = true; state.error = null; })
      .addCase(fetchHCPs.fulfilled, (state, action) => { state.loading = false; state.list = action.payload; })
      .addCase(fetchHCPs.rejected,  (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(createHCP.fulfilled, (state, action) => {
        state.list.push(action.payload);
        // Keep list sorted alphabetically after adding
        state.list.sort((a, b) => a.name.localeCompare(b.name));
      });
  },
});

export const { selectHCP } = hcpSlice.actions;
export default hcpSlice.reducer;
