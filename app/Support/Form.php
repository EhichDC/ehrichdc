<?php

namespace App\Support;

use Illuminate\Support\Arr;
use Illuminate\Support\HtmlString;

/**
 * Ersatz für laravelcollective/html 5.2 (Facade "Form"), nur die Methoden, die die Views nutzen.
 * Erzeugt dasselbe Markup, inkl. Wiederbefüllen aus old() und id-Vergabe über vorherige Labels.
 */
class Form
{
    /** Namen, für die ein Label erzeugt wurde; Inputs mit gleichem Namen bekommen dann id="name". */
    protected static array $labels = [];

    public static function open(array $options = [])
    {
        $method = strtoupper(Arr::get($options, 'method', 'post'));

        $attributes = [
            'method' => $method === 'GET' ? 'GET' : 'POST',
            'action' => static::action($options),
            'accept-charset' => 'UTF-8',
        ];

        $append = '';
        if (in_array($method, ['DELETE', 'PATCH', 'PUT'])) {
            $append .= static::hidden('_method', $method);
        }
        if ($method !== 'GET') {
            $append .= static::hidden('_token', csrf_token());
        }

        if (! empty($options['files'])) {
            $options['enctype'] = 'multipart/form-data';
        }

        $attributes = array_merge($attributes, Arr::except($options, ['method', 'url', 'route', 'action', 'files']));

        return new HtmlString('<form'.static::attributes($attributes).'>'.$append);
    }

    public static function close()
    {
        static::$labels = [];

        return new HtmlString('</form>');
    }

    public static function label($name, $value = null, $options = [])
    {
        static::$labels[] = $name;

        $value = e($value ?? ucwords(str_replace('_', ' ', $name)));

        return new HtmlString('<label for="'.$name.'"'.static::attributes($options).'>'.$value.'</label>');
    }

    public static function input($type, $name, $value = null, $options = [])
    {
        $options = (array) $options;

        if (! isset($options['name'])) {
            $options['name'] = $name;
        }

        $id = static::id($name, $options);

        if (! in_array($type, ['file', 'password', 'checkbox', 'radio'])) {
            $value = static::value($name, $value);
        }

        $options = array_merge($options, compact('type', 'value', 'id'));

        return new HtmlString('<input'.static::attributes($options).'>');
    }

    public static function text($name, $value = null, $options = [])
    {
        return static::input('text', $name, $value, $options);
    }

    public static function email($name, $value = null, $options = [])
    {
        return static::input('email', $name, $value, $options);
    }

    public static function tel($name, $value = null, $options = [])
    {
        return static::input('tel', $name, $value, $options);
    }

    public static function hidden($name, $value = null, $options = [])
    {
        return static::input('hidden', $name, $value, $options);
    }

    /** Wie 5.2: zweiter Parameter sind die Optionen, weitere Argumente werden ignoriert. */
    public static function password($name, $options = [])
    {
        return static::input('password', $name, '', $options);
    }

    public static function file($name, $options = [])
    {
        return static::input('file', $name, null, $options);
    }

    public static function submit($value = null, $options = [])
    {
        return static::input('submit', null, $value, $options);
    }

    public static function button($value = null, $options = [])
    {
        $options = (array) $options;

        if (! array_key_exists('type', $options)) {
            $options['type'] = 'button';
        }

        return new HtmlString('<button'.static::attributes($options).'>'.$value.'</button>');
    }

    public static function textarea($name, $value = null, $options = [])
    {
        $options = (array) $options;

        if (! isset($options['name'])) {
            $options['name'] = $name;
        }

        if (isset($options['size'])) {
            [$cols, $rows] = explode('x', $options['size']);
            unset($options['size']);
        } else {
            $cols = Arr::get($options, 'cols', 50);
            $rows = Arr::get($options, 'rows', 10);
        }
        $options = array_merge($options, compact('cols', 'rows'));
        $options['id'] = static::id($name, $options);

        $value = (string) static::value($name, $value);

        return new HtmlString('<textarea'.static::attributes($options).'>'.e($value).'</textarea>');
    }

    public static function select($name, $list = [], $selected = null, $options = [])
    {
        $options = (array) $options;
        $selected = static::value($name, $selected);

        $options['id'] = static::id($name, $options);

        if (! isset($options['name'])) {
            $options['name'] = $name;
        }

        $html = [];
        if (isset($options['placeholder'])) {
            $html[] = static::option($options['placeholder'], '', $selected === null || $selected === '');
            unset($options['placeholder']);
        }

        foreach ((array) $list as $value => $display) {
            if (is_array($display)) {
                $group = [];
                foreach ($display as $groupValue => $groupDisplay) {
                    $group[] = static::option($groupDisplay, $groupValue, static::isSelected($groupValue, $selected));
                }
                $html[] = '<optgroup label="'.e($value).'">'.implode('', $group).'</optgroup>';
            } else {
                $html[] = static::option($display, $value, static::isSelected($value, $selected));
            }
        }

        return new HtmlString('<select'.static::attributes($options).'>'.implode('', $html).'</select>');
    }

    public static function radio($name, $value = null, $checked = null, $options = [])
    {
        if (is_null($value)) {
            $value = $name;
        }

        $old = static::old($name);
        if (! is_null($old)) {
            $checked = $old == $value;
        }

        return static::checkable('radio', $name, $value, $checked, $options);
    }

    public static function checkbox($name, $value = 1, $checked = null, $options = [])
    {
        if (! empty(session()->getOldInput())) {
            $old = static::old($name);
            $checked = is_array($old) ? in_array($value, $old) : (bool) $old;
        }

        return static::checkable('checkbox', $name, $value, $checked, $options);
    }

    protected static function checkable($type, $name, $value, $checked, $options)
    {
        $options = (array) $options;

        if ($checked) {
            $options['checked'] = 'checked';
        }

        return static::input($type, $name, $value, $options);
    }

    protected static function option($display, $value, $selected)
    {
        $attributes = ['value' => $value, 'selected' => $selected ? 'selected' : null];

        return '<option'.static::attributes($attributes).'>'.e($display).'</option>';
    }

    protected static function isSelected($value, $selected)
    {
        if (is_array($selected)) {
            return in_array($value, $selected);
        }

        return (string) $value === (string) $selected;
    }

    protected static function action(array $options)
    {
        if (isset($options['url'])) {
            return is_array($options['url'])
                ? url($options['url'][0], array_slice($options['url'], 1))
                : url($options['url']);
        }

        if (isset($options['route'])) {
            return is_array($options['route'])
                ? route($options['route'][0], array_slice($options['route'], 1))
                : route($options['route']);
        }

        if (isset($options['action'])) {
            return is_array($options['action'])
                ? action($options['action'][0], array_slice($options['action'], 1))
                : action($options['action']);
        }

        return url()->current();
    }

    protected static function id($name, array $options)
    {
        if (array_key_exists('id', $options)) {
            return $options['id'];
        }

        return in_array($name, static::$labels) ? $name : null;
    }

    protected static function value($name, $value)
    {
        if (is_null($name)) {
            return $value;
        }

        $old = static::old($name);
        if (! is_null($old) && $name !== '_method') {
            return $old;
        }

        return $value;
    }

    protected static function old($name)
    {
        // lab[user][email] -> lab.user.email
        $key = str_replace(['.', '[]', '[', ']'], ['_', '', '.', ''], (string) $name);

        return session()->getOldInput($key);
    }

    protected static function attributes($attributes)
    {
        $html = [];

        foreach ((array) $attributes as $key => $value) {
            if (is_numeric($key)) {
                $key = $value;
            }
            if (! is_null($value)) {
                $html[] = $key.'="'.e($value).'"';
            }
        }

        return count($html) > 0 ? ' '.implode(' ', $html) : '';
    }
}
