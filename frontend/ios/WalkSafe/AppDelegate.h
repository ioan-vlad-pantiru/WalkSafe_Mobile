#import <RCTAppDelegate.h>
#import <UIKit/UIKit.h>
#import <Expo/Expo.h>

@interface AppDelegate : EXAppDelegateWrapper

@end

// Apps built with the iOS 27 SDK must adopt the scene life cycle (Apple TN3187).
// Expo SDK 52 has no scene support, so this moves its window into the scene.
@interface SceneDelegate : UIResponder <UIWindowSceneDelegate>

@property (nonatomic, strong) UIWindow *window;

@end
