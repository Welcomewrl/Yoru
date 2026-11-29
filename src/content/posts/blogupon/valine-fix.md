---
title: '关于Valine评论无法使用的解决方案'
description: '关于Hexo主题flexblock使用valine评论的方法'
pubDate: 2023-10-01
category: '技术随笔'
tags: []
---
# 关于Hexo主题flexblock使用valine评论的方法

![](https://img2.baidu.com/it/u=1958188303,179542407&fm=253&fmt=auto&app=138&f=JPEG?w=500&h=501)

# 2026/4/3 注：后来发现是LanCloud国外版不支持国内服务了...大家就把这个当成Valine部署教程吧
# 前言： 

前段时间接触了valine这个评论插件（现在有Waline了，不过配置更为复杂，这里先讲valine），突发奇想想要给我的博客装上。正值中秋国庆小长假，正好有时间搞搞。

# 开始：

我刚开始是看的[这篇文章](http://www.zlprogram.com/Show/25/05DC54N8.shtmlhttp://www.zlprogram.com/Show/25/05DC54N8.shtml),按照步骤登陆 [LeanCloud](leancloud.cn)（中国版），中国版注册需要使用手机号验证，而
验证需要验证一个验证码，然后我发现了一个问题：

滑块推不动

这个滑块咋都推不动？

我当时寻思可能是网不好，于是我重新刷新了一下，可是还是不行。

哎？咋回事？

我去看了看问题解决，他叫我按一下按钮再拖，还是不行。

于是我登录上了 [LeanCloud](leancloud.app)（国外版），这个就简单多了，用邮箱收个验证码即可。

验证邮箱后，点击控制台首页中的’Create app’创建一个新的应用，选择开发版,名称随便取。![](https://i.loli.net/2019/06/21/5d0c995c86fac81746.jpg)

创建一个应用后打开设置——-应用凭证,把App ID和App key复制下来。

![](https://i.loli.net/2019/06/21/5d0c997a60baa24436.jpg)

在`_config.flexblock.yml`中的第31,32行的引号后面填上App id和App key。

保存，在博客文件夹中运行git bash ，输入`hexo g&&hexo s`，运行!

可以看到，对话框出来了。

可是，点击提交后，提交按钮变白，按不动了。Valine卡死了。

这是为什么呢？我查遍了全网也没有找到答案。

没法子，没有人先上，那我先来！

根据按钮发白这个现象，可以断定是信息没有发出去。是不是因为用的是国外版，服务器在国外的原因？

于是我开了加速器，发现发出去了。

还真是！

于是我再次去了leanCloud中文版。因为leancloud国内外账号不串通，于是我只好在注册一个。这次倒是

非常顺利，验证码顺利通过了。

同样的步骤，获取了app id和app key后在31,32行填写完毕，再次本地预览一下。

可以了！

#
