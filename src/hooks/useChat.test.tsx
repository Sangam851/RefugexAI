import { renderHook } from '@testing-library/react';
import { vi,it,expect } from 'vitest';
vi.mock('./useAuth',()=>({useAuth:()=>({user:null})}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{}}));
import { useChat } from './useChat';
const first={id:'one',content:'question',isUser:true,timestamp:'07:00'};
it('does not overwrite the active transcript when its cache changes',()=>{
 const {result,rerender}=renderHook(({initialMessages})=>useChat({threadId:'thread',initialMessages}),{initialProps:{initialMessages:[first]}});
 rerender({initialMessages:[first,{...first,id:'two',content:'stale cache'}]});expect(result.current.messages).toHaveLength(1);expect(result.current.messages[0].content).toBe('question');
});
it('hydrates an empty opened conversation from saved messages',()=>{
 const {result,rerender}=renderHook(({initialMessages})=>useChat({threadId:'thread',initialMessages}),{initialProps:{initialMessages:[]}});
 rerender({initialMessages:[first]});expect(result.current.messages[0].content).toBe('question');
});
