import static org.junit.Assert.*;
import org.junit.Test;

public class AppTest {
    @Test public void editAndNavigate() {
        App.add("1,2,3");
        assertEquals("2",App.select("next"));
        assertEquals("3",App.select("next"));
        assertEquals("2",App.select("back"));
        assertEquals("3",App.select("forward"));
        App.edit("remove","3");
        assertTrue(App.state().startsWith("1,2\n1\n"));
        App.edit("undo","");
        assertTrue(App.state().startsWith("1,2,3\n"));
        App.edit("redo","");
        App.edit("up","2");
        assertTrue(App.state().startsWith("2,1\n"));
        App.edit("undo","");
        App.add("4");
        App.edit("redo","");
        assertTrue(App.state().startsWith("1,2,4\n"));
        for(String id:new String[]{"1","2","4"})App.edit("remove",id);
        assertEquals("",App.select("next"));
    }
}
