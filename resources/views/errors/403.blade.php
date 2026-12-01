@extends('errors.layout')

@section('title', '403 - غير مصرح بالوصول')
@section('code', '403')
@section('badge', 'رمز الخطأ 403 • وصول غير مصرح به')
@section('badge-class', 'badge-amber')
@section('message', 'غير مصرح لك باستعراض هذه الصفحة')
@section('description', 'هذه المنطقة مخصصة لأدوار إدارية أو طبية محددة. يرجى التأكد من تسجيل الدخول بالحساب الصحيح الذي يمتلك الصلاحية.')
