package campus;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import jakarta.servlet.http.HttpSession;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.socket.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.dao.DuplicateKeyException;

@SpringBootApplication
@RestController
@EnableWebSocket
public class Market implements WebSocketConfigurer, CommandLineRunner {
    public static void main(String[] args) { SpringApplication.run(Market.class, args); }
    final JdbcTemplate db;
    final TransactionTemplate tx;
    final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    final Set<WebSocketSession> clients = ConcurrentHashMap.newKeySet();

    Market(JdbcTemplate db, TransactionTemplate tx) {
        this.db = db;
        this.tx = tx;
    }

    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(new TextWebSocketHandler() {
            public void afterConnectionEstablished(WebSocketSession s) { clients.add(s); }
            public void afterConnectionClosed(WebSocketSession s, CloseStatus status) { clients.remove(s); }
        }, "/live");
    }

    // Send invalidations only. Each browser loads its own authorized view.
    void refresh() {
        for (var s : clients) {
            try { synchronized(s) { s.sendMessage(new TextMessage("refresh")); } }
            catch (Exception e) { clients.remove(s); }
        }
    }

    public void run(String... args) {
        if (db.queryForObject("select count(*) from lots", Integer.class) != 0) return;
        String[] titles = {"Studio headphones","City single speed","35mm film camera","Study lamp","Algorithms, 4th ed.","Acoustic guitar"};
        String[] cats = {"Tech","Cycles","Tech","Room","Books","Music"};
        String[] places = {"Library","Clock Tower","Rotunda","NAB","Library","SAC"};
        String[] descriptions = {"Over-ear, wired. Includes a 3.5 mm adapter and carry pouch.","Medium frame. Fresh brake pads, bell and a lock included.","Manual focus and a 50mm lens. Bring film to test it.","Adjustable metal shade. Warm LED bulb included.","A few pencil notes in the first chapter.","Steel strings, soft case and a spare set of strings."};
        int[] prices = {1800,3200,4500,350,550,2100};
        for (int i=0;i<titles.length;i++) {
            long now = System.currentTimeMillis();
            String id = "sample"+i;
            db.update("insert into lots values(?,?,?,?,?,?,?,?,?,?,?)", id,titles[i],"demo_"+places[i].replace(" ",""),cats[i],places[i],descriptions[i],"art"+i,prices[i],"demo_ali",now+1000L*(937+7200*i),now-i);
            for(int k=3;k>=0;k--) db.update("insert into offers values(?,?,?,?)",id,k%2==0?"demo_ali":"demo_isha",prices[i]-k*50,now-60000*(k+1));
        }
    }

    static void check(boolean ok,String message) {
        if(!ok) throw new IllegalArgumentException(message);
    }
    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(org.springframework.http.HttpStatus.BAD_REQUEST)
    String invalid(IllegalArgumentException e) { return e.getMessage(); }

    @GetMapping("/api")
    Map<String,Object> state(HttpSession session) {
        String me = Objects.toString(session.getAttribute("me"),"");
        return Map.of("me",me,"now",System.currentTimeMillis(),
            "bio",db.queryForList("select bio from members where handle=?",String.class,me).stream().findFirst().orElse(""),
            "lots",db.queryForList("select l.*, m.bio from lots l left join members m on m.handle=l.seller order by created desc"),
            "offers",db.queryForList("select * from offers order by amount desc"),
            "saved",db.queryForList("select lot from saved where handle=?",String.class,me),
            "messages",db.queryForList("select messages.* from messages join lots on lots.id=messages.lot where buyer=? or seller=? order by sent",me,me));
    }

    String field(Map<String,String> input,String key,int max) {
        String value = input.getOrDefault(key,"").strip();
        check(!value.isBlank() && value.length()<=max,"Check "+key);
        return value;
    }
    int number(Map<String,String> input,String key,int max) {
        String value=field(input,key,8);
        check(value.matches("[0-9]+") && Integer.parseInt(value)>0 && Integer.parseInt(value)<=max,"Check "+key);
        return Integer.parseInt(value);
    }

    @PostMapping(value="/api/{action}", consumes="application/json", headers="X-Market=1")
    void change(@PathVariable String action,@RequestBody Map<String,String> input,HttpSession session,jakarta.servlet.http.HttpServletRequest request) {
        if(action.equals("logout")) { session.invalidate(); return; }
        if(action.equals("register") || action.equals("login")) {
            String name=field(input,"handle",24).toLowerCase(Locale.ROOT);
            String password=input.getOrDefault("password","");
            check(name.matches("[a-z0-9_]{3,24}") && !name.startsWith("demo_"),"Use 3–24 letters, digits or underscores. The demo_ prefix is reserved.");
            check(password.length()>=8 && password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length<=72,"Use 8–72 bytes for your password.");
            if(action.equals("register")) {
                try { db.update("insert into members(handle,pass) values(?,?)",name,encoder.encode(password)); }
                catch(DuplicateKeyException e) { throw new IllegalArgumentException("That handle is in use."); }
            } else {
                var hashes=db.queryForList("select pass from members where handle=?",String.class,name);
                check(!hashes.isEmpty() && encoder.matches(password,hashes.getFirst()),"Incorrect handle or password.");
            }
            request.changeSessionId();
            session.setAttribute("me",name);
            return;
        }
        String me=(String)session.getAttribute("me");
        check(me!=null,"Sign in again.");
        String id=input.get("id");
        tx.executeWithoutResult(status -> {
            if(action.equals("profile")) {
                String bio=input.getOrDefault("bio","").strip();
                check(bio.length()<=140,"Bio too long");
                db.update("update members set bio=? where handle=?",bio,me);
                return;
            }
            if(action.equals("sell")) {
                String photo=input.getOrDefault("photo","");
                check(photo.isEmpty() || (photo.startsWith("data:image/jpeg;base64,") && photo.length()<900000),"Choose a smaller photo.");
                long now=System.currentTimeMillis();
                db.update("insert into lots values(?,?,?,?,?,?,?,?,?,?,?)",UUID.randomUUID().toString(),field(input,"title",80),me,
                    field(input,"category",32),field(input,"pickup",60),field(input,"details",700),photo,number(input,"price",999999),null,
                    now+60000L*number(input,"minutes",10080),now);
                return;
            }
            // Read the price and clock only after obtaining the auction's row lock.
            var rows=db.queryForList("select id,seller,price,leader,deadline from lots where id=? for update",id);
            check(!rows.isEmpty(),"Unknown listing");
            var item=rows.getFirst();
            // MySQL's default collation also matches differently cased IDs.
            // Keep the listing ID identical across offers, messages and saved items.
            check(id.equals(item.get("id")), "Unknown listing");
            boolean owner=me.equals(item.get("seller"));
            switch(action) {
                case "save" -> {
                    if(db.update("delete from saved where handle=? and lot=?",me,id)==0)
                        db.update("insert into saved values(?,?)",me,id);
                }
                case "bid" -> {
                    long now=System.currentTimeMillis();
                    long end=((Number)item.get("deadline")).longValue();
                    int amount=number(input,"amount",10000000);
                    check(now<end,"This auction has ended.");
                    check(!owner,"You own this listing.");
                    check(!me.equals(item.get("leader")),"You're already leading.");
                    check(amount>=((Number)item.get("price")).intValue()+(item.get("leader")==null?0:10),"The price changed. Check the minimum bid.");
                    db.update("insert into offers values(?,?,?,?)",id,me,amount,now);
                    db.update("update lots set price=?,leader=?,deadline=? where id=?",amount,me,Math.max(end,now+30000),id);
                }
                case "chat" -> {
                    String buyer=owner?field(input,"buyer",24):me;
                    check(!id.startsWith("sample"),"Sample sellers are offline.");
                    if(owner) check(db.queryForObject("select count(*) from messages where lot=? and buyer=?",Integer.class,id,buyer)>0,"Unknown thread");
                    db.update("insert into messages values(?,?,?,?,?)",id,me,buyer,field(input,"body",500),System.currentTimeMillis());
                }
                default -> throw new IllegalArgumentException("Unknown action");
            }
        });
        refresh();
    }
}
