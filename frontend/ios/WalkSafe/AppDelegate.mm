#import "AppDelegate.h"

#import <React/RCTBundleURLProvider.h>
#import <React/RCTLinkingManager.h>

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  self.moduleName = @"main";

  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};

  return [super application:application didFinishLaunchingWithOptions:launchOptions];
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self bundleURL];
}

- (NSURL *)bundleURL
{
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@".expo/.virtual-metro-entry"];
#else
  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
#endif
}

// Linking API
- (BOOL)application:(UIApplication *)application openURL:(NSURL *)url options:(NSDictionary<UIApplicationOpenURLOptionsKey,id> *)options {
  return [super application:application openURL:url options:options] || [RCTLinkingManager application:application openURL:url options:options];
}

// Universal Links
- (BOOL)application:(UIApplication *)application continueUserActivity:(nonnull NSUserActivity *)userActivity restorationHandler:(nonnull void (^)(NSArray<id<UIUserActivityRestoring>> * _Nullable))restorationHandler {
  BOOL result = [RCTLinkingManager application:application continueUserActivity:userActivity restorationHandler:restorationHandler];
  return [super application:application continueUserActivity:userActivity restorationHandler:restorationHandler] || result;
}

// Explicitly define remote notification delegates to ensure compatibility with some third-party libraries
- (void)application:(UIApplication *)application didRegisterForRemoteNotificationsWithDeviceToken:(NSData *)deviceToken
{
  return [super application:application didRegisterForRemoteNotificationsWithDeviceToken:deviceToken];
}

// Explicitly define remote notification delegates to ensure compatibility with some third-party libraries
- (void)application:(UIApplication *)application didFailToRegisterForRemoteNotificationsWithError:(NSError *)error
{
  return [super application:application didFailToRegisterForRemoteNotificationsWithError:error];
}

// Explicitly define remote notification delegates to ensure compatibility with some third-party libraries
- (void)application:(UIApplication *)application didReceiveRemoteNotification:(NSDictionary *)userInfo fetchCompletionHandler:(void (^)(UIBackgroundFetchResult))completionHandler
{
  return [super application:application didReceiveRemoteNotification:userInfo fetchCompletionHandler:completionHandler];
}

@end

@implementation SceneDelegate

- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session options:(UISceneConnectionOptions *)connectionOptions
{
  if (![scene isKindOfClass:[UIWindowScene class]]) {
    return;
  }

  // React Native already created this window in didFinishLaunchingWithOptions.
  self.window = UIApplication.sharedApplication.delegate.window;
  self.window.windowScene = (UIWindowScene *)scene;
  [self.window makeKeyAndVisible];

  [self scene:scene openURLContexts:connectionOptions.URLContexts];
  for (NSUserActivity *userActivity in connectionOptions.userActivities) {
    [self scene:scene continueUserActivity:userActivity];
  }
}

// With scenes, UIKit no longer calls the app delegate for the events below,
// but Expo modules still listen for them there.

- (void)scene:(UIScene *)scene openURLContexts:(NSSet<UIOpenURLContext *> *)URLContexts
{
  UIApplication *application = UIApplication.sharedApplication;
  for (UIOpenURLContext *context in URLContexts) {
    [application.delegate application:application openURL:context.URL options:@{}];
  }
}

- (void)scene:(UIScene *)scene continueUserActivity:(NSUserActivity *)userActivity
{
  UIApplication *application = UIApplication.sharedApplication;
  [application.delegate application:application
               continueUserActivity:userActivity
                 restorationHandler:^(NSArray<id<UIUserActivityRestoring>> *_Nullable objects) {}];
}

- (void)sceneDidBecomeActive:(UIScene *)scene
{
  UIApplication *application = UIApplication.sharedApplication;
  if ([application.delegate respondsToSelector:@selector(applicationDidBecomeActive:)]) {
    [application.delegate applicationDidBecomeActive:application];
  }
}

- (void)sceneWillResignActive:(UIScene *)scene
{
  UIApplication *application = UIApplication.sharedApplication;
  if ([application.delegate respondsToSelector:@selector(applicationWillResignActive:)]) {
    [application.delegate applicationWillResignActive:application];
  }
}

- (void)sceneWillEnterForeground:(UIScene *)scene
{
  UIApplication *application = UIApplication.sharedApplication;
  if ([application.delegate respondsToSelector:@selector(applicationWillEnterForeground:)]) {
    [application.delegate applicationWillEnterForeground:application];
  }
}

- (void)sceneDidEnterBackground:(UIScene *)scene
{
  UIApplication *application = UIApplication.sharedApplication;
  if ([application.delegate respondsToSelector:@selector(applicationDidEnterBackground:)]) {
    [application.delegate applicationDidEnterBackground:application];
  }
}

@end
