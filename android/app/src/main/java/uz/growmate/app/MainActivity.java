package uz.growmate.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdaterPlugin.class);
        registerPlugin(GoogleSignInPlugin.class);
        registerPlugin(NotifierPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
