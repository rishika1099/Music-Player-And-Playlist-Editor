import java.util.*;
import org.teavm.jso.JSExport;

public class App {
    static LinkedList<String> playlist=new LinkedList<>();
    static final Deque<LinkedList<String>> undo=new ArrayDeque<>(), redo=new ArrayDeque<>();
    static final Deque<String> back=new ArrayDeque<>(), forward=new ArrayDeque<>();
    static String current="";

    public static void main(String[] args) {}

    static void remember(){
        undo.push(new LinkedList<>(playlist));
        if(undo.size()>80)undo.removeLast();
        redo.clear();
    }
    @JSExport public static void add(String ids){
        if(ids.isEmpty())return;
        remember();
        for(String id:ids.split(","))if(!playlist.contains(id))playlist.add(id);
        reconcile();
    }
    static void reconcile(){
        if(!playlist.contains(current))current=playlist.isEmpty()?"":playlist.getFirst();
    }
    @JSExport public static void edit(String op,String id){
        int idx=playlist.indexOf(id);
        if(op.equals("undo")||op.equals("redo")){
            Deque<LinkedList<String>> from=op.equals("undo")?undo:redo;
            if(from.isEmpty())return;
            (from==undo?redo:undo).push(playlist);
            playlist=from.pop();
        }else if(op.equals("shuffle")&&playlist.size()>1){
            remember();
            Collections.shuffle(playlist);
            if(playlist.equals(undo.peek()))playlist.addLast(playlist.removeFirst());
        }else if(idx>=0 && op.equals("remove")){
            remember();
            playlist.remove(idx);
        }else if(idx>=0 && (op.equals("up")||op.equals("down"))){
            int dest=idx+(op.equals("up")?-1:1);
            if(dest<0||dest>=playlist.size())return;
            remember();
            Collections.swap(playlist,idx,dest);
        }
        reconcile();
    }
    static void navigate(Deque<String> from,Deque<String> to){
        while(!from.isEmpty()){
            String id=from.pop();
            if(!playlist.contains(id)||id.equals(current))continue;
            to.push(current);
            current=id;
            return;
        }
    }
    @JSExport public static String select(String id){
        if(playlist.isEmpty())return "";
        if(id.equals("back"))navigate(back,forward);
        else if(id.equals("forward"))navigate(forward,back);
        else{
            int index=playlist.indexOf(current);
            if(id.equals("next"))id=playlist.get((index+1)%playlist.size());
            if(id.equals("previous"))id=playlist.get((index+playlist.size()-1)%playlist.size());
            if(playlist.contains(id)&&!id.equals(current)){
                back.push(current);
                forward.clear();
                current=id;
            }
        }
        return current;
    }
    static boolean available(Deque<String> history){
        for(String id:history)if(playlist.contains(id)&&!id.equals(current))return true;
        return false;
    }
    @JSExport public static String state(){
        return String.join(",",playlist)+"\n"+current+"\n"+(!undo.isEmpty())+"\n"+(!redo.isEmpty())+"\n"+available(back)+"\n"+available(forward);
    }
}
