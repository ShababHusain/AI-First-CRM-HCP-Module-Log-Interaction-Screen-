import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { chatApi } from '../api/client';

export const sendChatMessage = createAsyncThunk(
  'chat/send',
  async ({ message, history, hcpId }, { rejectWithValue }) => {
    try {
      const res = await chatApi.send(message, history, hcpId);
      return res.data;
    } catch (err) {
      // Pass the server error detail back so the UI can show it
      const detail = err.response?.data?.detail || err.message || 'Request failed';
      return rejectWithValue(detail);
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState: { messages: [], loading: false, error: null },
  reducers: {
    addUserMessage: (state, action) => {
      state.messages.push({ role: 'user', content: action.payload });
    },
    clearChat: (state) => {
      state.messages = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendChatMessage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.messages.push({
          role: 'assistant',
          content: action.payload.response,
          tool_used: action.payload.tool_used,
        });
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.messages.push({
          role: 'assistant',
          content: `⚠️ Error: ${action.payload || 'Something went wrong. Please try again.'}`,
        });
      });
  },
});

export const { addUserMessage, clearChat } = chatSlice.actions;
export default chatSlice.reducer;
